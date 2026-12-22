// Voicing lessons ahead of time. Used by /api/tts/warm (built-in lessons) and by /api/lesson, which
// starts voicing a lesson Claude has just written while the learner is still on the intro card.
import { parseNarration } from "@/lesson/script";
import type { Lesson } from "@/lesson/types";
import { synthesize, voiceInfo } from "./tts";

export type Line = { text: string; previous?: string; next?: string };

/** Every sentence Sage will say in this lesson, in the order she says them. */
export function lessonLines(lesson: Lesson): Line[] {
  const out: Line[] = [];
  for (const s of lesson.scenes) {
    const p = parseNarration(s.narration);
    p.sentences.forEach((S, i) => out.push({ text: S.text, previous: p.sentences[i - 1]?.text, next: p.sentences[i + 1]?.text }));
  }
  for (const q of lesson.quiz) out.push({ text: q.q });
  return out;
}

/** Voices the lines in order, two at a time (the voice engine runs two processes). */
export async function voiceLines(lines: Line[], voice?: string) {
  const v = voice ?? (await voiceInfo()).voice;
  let next = 0, made = 0, cached = 0, failed = 0;
  const lane = async () => {
    while (next < lines.length) {
      const r = await synthesize({ ...lines[next++], voice: v });
      if (!r.ok) failed++;
      else if (r.headers.get("x-tts-cache") === "hit") cached++;
      else made++;
    }
  };
  await Promise.all([lane(), lane()]);
  return { sentences: lines.length, made, cached, failed };
}
