// Voices built-in lessons ahead of time, so Sage never has to stop and think mid-lesson.
// Each sentence is cached on disk, so this only does real work once per machine.
//   /api/tts/warm                          every built-in lesson, every level
//   /api/tts/warm?lesson=heart&level=child  one lesson (level: child | teen | adult)
import { howToStudy } from "@/lesson/howToStudy";
import { layoutLesson } from "@/lesson/blueprint";
import { TOPICS } from "@/lesson/topics";
import type { Lesson, Level } from "@/lesson/types";
import { lessonLines, voiceLines, type Line } from "@/lib/warm";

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
  const lines: Line[] = (await lessons(q.get("lesson"), (q.get("level") as Level | null) ?? null)).flatMap(lessonLines);
  lines.push({ text: "Yes, that's it." }, { text: "Good try. Here's the full answer." });
  return Response.json(await voiceLines(lines, q.get("voice") ?? undefined));
}
