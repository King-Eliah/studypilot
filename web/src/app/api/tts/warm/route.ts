// Voices built-in lessons ahead of time, so Sage never has to stop and think mid-lesson.
// Each sentence is cached on disk, so this only does real work once per machine.
//   /api/tts/warm                      every built-in lesson, every level
//   /api/tts/warm?lesson=heart&level=kid  one lesson (level: child | teen | adult)
import { howToStudy } from "@/lesson/howToStudy";
import { layoutLesson } from "@/lesson/blueprint";
import { parseNarration } from "@/lesson/script";
import { TOPICS } from "@/lesson/topics";
import type { Lesson, Level } from "@/lesson/types";
import { synthesize, voiceInfo } from "@/lib/tts";

const LEVELS: Level[] = ["child", "teen", "adult"];

async function lessons(only: string | null, level: Level | null): Promise<Lesson[]> {
  const out: Lesson[] = [];
  for (const t of TOPICS) {
    if (only && t.id !== only) continue;
    if (t.id === "how-to-study") {
      out.push(howToStudy({ name: "", subject: "", examDate: null }));
      continue;
    }
    const bps = await t.load!();
    for (const l of level ? [level] : LEVELS) out.push(layoutLesson(bps[l], { id: t.id, level: l }));
  }
  return out;
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const voice = q.get("voice") ?? (await voiceInfo()).voice;
  const level = (q.get("level") as Level | null) ?? null;
  const texts: { text: string; previous?: string; next?: string }[] = [];
  for (const lesson of await lessons(q.get("lesson"), level)) {
    for (const s of lesson.scenes) {
      const p = parseNarration(s.narration);
      p.sentences.forEach((S, i) => texts.push({ text: S.text, previous: p.sentences[i - 1]?.text, next: p.sentences[i + 1]?.text }));
    }
    for (const qz of lesson.quiz) texts.push({ text: qz.q });
  }
  texts.push({ text: "Yes, that's it." }, { text: "Good try. Here's the full answer." });

  let made = 0, cached = 0, failed = 0;
  for (const t of texts) {
    const r = await synthesize({ ...t, voice });
    if (!r.ok) failed++;
    else if (r.headers.get("x-tts-cache") === "hit") cached++;
    else made++;
  }
  return Response.json({ sentences: texts.length, made, cached, failed });
}
