// Sage's lesson writer. Given a topic, or the text and pictures of uploaded slides, Claude writes a
// lesson blueprint (chapters, narration with board cues, a recall quiz) pitched at the learner's age.
// The browser lays the blueprint out on the board, so the model never chooses coordinates.

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { after } from "next/server";
import { LessonBlueprint, layoutLesson } from "@/lesson/blueprint";
import { lessonLines, voiceLines } from "@/lib/warm";

const Body = z.object({
  level: z.enum(["child", "teen", "adult"]),
  topic: z.string().max(400).optional(),
  name: z.string().max(60).optional(),
  file: z.string().max(200).optional(),
  slides: z
    .array(z.object({ page: z.number(), text: z.string().max(6000), image: z.string().max(1_500_000).optional() }))
    .max(60)
    .optional(),
});

const LEVEL: Record<"child" | "teen" | "adult", string> = {
  child:
    "The learner is a child, about 6 to 11. Use short sentences and everyday words. Explain with things a child knows: toys, food, pets, the playground. One idea per scene. Be warm and playful, never babyish. Board text must be very short.",
  teen:
    "The learner is a teenager, about 12 to 17, likely studying for school exams. Be direct and friendly. Use the correct terms, each explained the first time. Connect ideas to their life and to how exams ask about them.",
  adult:
    "The learner is an adult. Be respectful of their time and precise. Use real terminology and real-world applications. Skip filler, keep it brisk.",
};

const SYSTEM = `You are Sage, a teacher who explains things at a chalkboard while talking. You write short lessons that a voice reads aloud while the board draws.

How you teach (from learning science):
- Start with a hook: a question or a surprising fact the learner can picture.
- One idea per scene. Concrete example first, then the general rule.
- Say it and show it: the board shows a few words or a simple diagram while you talk. Never put full sentences on the board.
- Ask the learner to think, for example "Before I show you, guess...". Then answer.
- End with a short recap scene, then the quiz checks recall, not recognition.
- Be accurate. If you are unsure of a fact, leave it out. When teaching from slides, teach what the slides cover, explain it better than the slides do, and do not add claims the slides don't support beyond common, well-established background.

Writing narration:
- It is spoken by a text-to-speech voice: plain words, no markdown, no lists, no emoji, no symbols that can't be read aloud. Write numbers so they read naturally.
- 2 to 4 sentences per scene, under 70 words.
- Put the markers {0}, {1}, ... just before the words where each board element should appear, in order. Every element of the scene's block needs its marker exactly once.

Choosing blocks: pick the block that fits the idea. A process that repeats is a cycle; ordered actions are steps; two contrasting things are compare; a key word is term; amounts are bars; working with numbers is equation; history is timeline; a list of features is points; opening and closing cards are title. Vary the blocks across the lesson. When slides are provided, use slide blocks for the most important slides (page numbers refer to the uploaded slides), mixed with other blocks that explain them.`;

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("lesson writer: ANTHROPIC_API_KEY is not set");
    return Response.json({ error: "Sage's lesson writer isn't connected right now. The lessons on the shelf still work." }, { status: 503 });
  }
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return Response.json({ error: "That request didn't look right." }, { status: 400 });
  }
  if (!body.topic?.trim() && !body.slides?.length) {
    return Response.json({ error: "Give Sage a topic or some slides." }, { status: 400 });
  }

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  const who = body.name?.trim() ? `The learner's name is ${body.name.trim()}. Use it once, in the first scene. ` : "";
  if (body.slides?.length) {
    content.push({
      type: "text",
      text: `${LEVEL[body.level]} ${who}\nTeach a lesson from these slides${body.file ? ` (from "${body.file}")` : ""}. ${body.topic?.trim() ? `The learner says: "${body.topic.trim()}". ` : ""}There are ${body.slides.length} slides; each comes as its page number, its text, and a picture when available.`,
    });
    let pictures = 0;
    for (const s of body.slides) {
      content.push({ type: "text", text: `Slide ${s.page}:\n${s.text.trim() || "(no text on this slide)"}` });
      if (s.image && pictures < 20) {
        pictures++;
        content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: s.image } });
      }
    }
  } else {
    content.push({ type: "text", text: `${LEVEL[body.level]} ${who}\nTeach this: ${body.topic!.trim()}\nThere are no slides, so do not use slide blocks.` });
  }

  const client = new Anthropic();
  try {
    const msg = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content }],
      output_config: { format: betaZodOutputFormat(LessonBlueprint), effort: "medium" },
    });
    if (msg.stop_reason === "refusal") {
      return Response.json({ error: "Sage can't teach that one. Try a different topic." }, { status: 422 });
    }
    if (msg.stop_reason === "max_tokens" || !msg.parsed_output) {
      return Response.json({ error: "Sage ran out of room writing that lesson. Try a narrower topic or fewer slides." }, { status: 502 });
    }
    const bp = msg.parsed_output;
    // slide blocks may only point at slides that exist
    const pages = new Set(body.slides?.map((s) => s.page) ?? []);
    bp.scenes = bp.scenes.filter((s) => s.block.type !== "slide" || pages.has(s.block.page)).slice(0, 9);
    if (bp.scenes.length < 2 || bp.quiz.length < 1) {
      return Response.json({ error: "Sage's lesson came out too short. Try again." }, { status: 502 });
    }
    // start voicing the lesson now, while the learner reads the intro card
    after(() => voiceLines(lessonLines(layoutLesson(bp, { id: "new", level: body.level }))).catch(() => {}));
    return Response.json({ blueprint: bp, model: msg.model, usage: msg.usage });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "Sage is busy right now. Try again in a minute." }, { status: 429 });
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      console.error("lesson writer: the Anthropic API rejected ANTHROPIC_API_KEY", e.status);
      return Response.json({ error: "Sage's lesson writer isn't connected right now. The lessons on the shelf still work." }, { status: 503 });
    }
    if (e instanceof Anthropic.BadRequestError) {
      const credit = /credit|billing|balance/i.test(e.message);
      if (credit) console.error("lesson writer: Anthropic account is out of credits");
      return Response.json({ error: credit ? "Sage's lesson writer is out of credits for now. The lessons on the shelf still work." : "Sage couldn't read that request." }, { status: credit ? 503 : 400 });
    }
    if (e instanceof Anthropic.APIError) return Response.json({ error: "Sage's lesson writer had a problem. Try again." }, { status: 502 });
    console.error("lesson writer", e);
    return Response.json({ error: "Sage couldn't write that lesson. Try again." }, { status: 500 });
  }
}
