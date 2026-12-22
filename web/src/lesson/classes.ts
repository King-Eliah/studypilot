"use client";

// Classes group lessons, the way a school timetable does: a few built-in classes from the shelf,
// plus classes the learner makes (from a topic or a slide deck). Classes they make live in the
// browser's IndexedDB next to the lessons Sage wrote for them.

import { del, get, keys, set } from "idb-keyval";
import type { Doodle } from "./doodles";
import { TOPICS } from "./topics";
import { listLessons, type SavedLesson } from "./store";

export type LessonRef = { id: string; title: string; blurb: string; art: Doodle; href: string };

export type ClassInfo = {
  id: string;
  name: string;
  blurb: string;
  /** Door colour. */
  color: string;
  art: Doodle;
  lessons: LessonRef[];
  mine: boolean;
};

const topicRef = (id: string): LessonRef => {
  const t = TOPICS.find((x) => x.id === id)!;
  return { id: t.id, title: t.title, blurb: t.blurb, art: t.art, href: `/lesson/${t.id}` };
};

export const BUILT_IN: ClassInfo[] = [
  { id: "start-here", name: "Start here", blurb: "How learning works, and the study methods that research backs.", color: "#2f4a40", art: "bulb", lessons: [topicRef("how-to-study")], mine: false },
  { id: "science", name: "Science", blurb: "Water that's older than the dinosaurs, and the pump in your chest.", color: "#2c5566", art: "drop", lessons: [topicRef("water-cycle"), topicRef("heart")], mine: false },
  { id: "maths", name: "Maths", blurb: "Fractions, from pizza slices to price tags.", color: "#5e3a57", art: "pie", lessons: [topicRef("fractions")], mine: false },
  { id: "money", name: "Money", blurb: "Why starting early beats saving more.", color: "#6e5320", art: "growth", lessons: [topicRef("compound-interest")], mine: false },
];

const MINE_COLORS = ["#3b578a", "#8a3f35", "#4c6a38", "#4a4f8f", "#7b4a2a", "#2f6b66"];
const MINE_ART: Doodle[] = ["book", "star", "globe", "magnifier", "target", "leaf", "calendar", "plant"];

type StoredClass = { id: string; name: string; color: string; art: Doodle; createdAt: number };
const K = (id: string) => `class:${id}`;

/** The pseudo-class for lessons written before classes existed. */
const LOOSE: Omit<ClassInfo, "lessons"> = { id: "my-lessons", name: "My lessons", blurb: "Lessons Sage wrote for you.", color: "#4a4f8f", art: "book", mine: true };

const savedRef = (l: SavedLesson): LessonRef => ({
  id: l.id,
  title: l.title,
  blurb: l.summary,
  art: "book",
  href: `/lesson/${l.id}`,
});

async function storedClasses(): Promise<StoredClass[]> {
  const ks = (await keys()).filter((k) => typeof k === "string" && k.startsWith("class:")) as string[];
  const all = await Promise.all(ks.map((k) => get<StoredClass>(k)));
  return all.filter((c): c is StoredClass => !!c).sort((a, b) => a.createdAt - b.createdAt);
}

export async function listClasses(): Promise<ClassInfo[]> {
  const [stored, lessons] = await Promise.all([storedClasses().catch(() => []), listLessons().catch(() => [])]);
  const byClass = new Map<string, SavedLesson[]>();
  for (const l of lessons.slice().reverse()) {
    const known = l.classId && (stored.some((s) => s.id === l.classId) || BUILT_IN.some((b) => b.id === l.classId));
    const c = known ? l.classId! : LOOSE.id;
    byClass.set(c, [...(byClass.get(c) ?? []), l]);
  }
  const mine: ClassInfo[] = stored.map((c) => ({ ...c, blurb: "", mine: true, lessons: (byClass.get(c.id) ?? []).map(savedRef) }));
  const loose = byClass.get(LOOSE.id);
  if (loose?.length) mine.push({ ...LOOSE, lessons: loose.map(savedRef) });
  const builtIn = BUILT_IN.map((c) => ({ ...c, lessons: [...c.lessons, ...(byClass.get(c.id) ?? []).map(savedRef)] }));
  return [...builtIn, ...mine];
}

export async function getClass(id: string): Promise<ClassInfo | undefined> {
  return (await listClasses()).find((c) => c.id === id);
}

export async function createClass(name: string): Promise<StoredClass> {
  const n = (await storedClasses().catch(() => [])).length;
  const c: StoredClass = {
    id: "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name: name.trim().slice(0, 60) || "New class",
    color: MINE_COLORS[n % MINE_COLORS.length],
    art: MINE_ART[n % MINE_ART.length],
    createdAt: Date.now(),
  };
  await set(K(c.id), c);
  return c;
}

export const deleteClass = (id: string) => del(K(id));

/** Which class a lesson belongs to, for the classroom's way back out. */
export async function classIdOf(lessonId: string, saved?: SavedLesson): Promise<string | undefined> {
  const b = BUILT_IN.find((c) => c.lessons.some((l) => l.id === lessonId));
  if (b) return b.id;
  if (!saved) return undefined;
  if (saved.classId && (BUILT_IN.some((c) => c.id === saved.classId) || (await get(K(saved.classId))))) return saved.classId;
  return LOOSE.id;
}

// ---------------------------------------------------------------- progress

export type Result = { score: number; of: number; at?: number };
export type LastLesson = { id: string; title: string; scene: number; of: number; at: number };

export function readResult(id: string): Result | null {
  try {
    const v = JSON.parse(localStorage.getItem(`studypilot.result.${id}`) ?? "null");
    return v && typeof v.score === "number" ? v : null;
  } catch {
    return null;
  }
}

export function readLast(): LastLesson | null {
  try {
    const v = JSON.parse(localStorage.getItem("studypilot.last") ?? "null");
    return v && typeof v.id === "string" ? v : null;
  } catch {
    return null;
  }
}

export function writeLast(l: LastLesson) {
  try { localStorage.setItem("studypilot.last", JSON.stringify(l)); } catch {}
}
