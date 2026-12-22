// Voices the whole of Lesson 1 ahead of time, so Sage never has to stop and think mid-lesson.
// Run once per machine (each sentence is cached): curl http://localhost:3000/api/tts/warm
import { howToStudy } from "@/lesson/howToStudy";
import { parseNarration } from "@/lesson/script";
import { synthesize, voiceInfo } from "@/lib/tts";

export async function GET(req: Request) {
  const voice = new URL(req.url).searchParams.get("voice") ?? (await voiceInfo()).voice;
  const lesson = howToStudy({ name: "", subject: "", examDate: null });
  const texts = [
    ...lesson.scenes.flatMap((s) => {
      const p = parseNarration(s.narration);
      return p.sentences.map((S, i) => ({ text: S.text, previous: p.sentences[i - 1]?.text, next: p.sentences[i + 1]?.text }));
    }),
    ...lesson.quiz.map((q) => ({ text: q.q, previous: undefined, next: undefined })),
    ...["Yes, that's it.", "Good try. Here's the full answer."].map((text) => ({ text, previous: undefined, next: undefined })),
  ];
  let made = 0, cached = 0, failed = 0;
  for (const t of texts) {
    const r = await synthesize({ ...t, voice });
    if (!r.ok) failed++;
    else if (r.headers.get("x-tts-cache") === "hit") cached++;
    else made++;
  }
  return Response.json({ sentences: texts.length, made, cached, failed });
}
