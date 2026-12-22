"use client";

// Lessons Sage wrote for this learner (from slides or "teach me anything"), kept in the browser's
// IndexedDB so they survive reloads without an account. Slide pictures are stored with the lesson.

import { del, get, keys, set } from "idb-keyval";
import type { LessonBlueprint, SlideImages } from "./blueprint";
import type { Level } from "./types";

export type SavedLesson = {
  id: string;
  title: string;
  summary: string;
  level: Level;
  source: { kind: "topic"; topic: string } | { kind: "slides"; file: string; pages: number };
  blueprint: LessonBlueprint;
  images: SlideImages;
  createdAt: number;
  /** The class it was written for; lessons from before classes existed have none. */
  classId?: string;
};

const K = (id: string) => `lesson:${id}`;

export const saveLesson = (l: SavedLesson) => set(K(l.id), l);
export const getLesson = (id: string) => get<SavedLesson>(K(id));
export const deleteLesson = (id: string) => del(K(id));

export async function listLessons(): Promise<SavedLesson[]> {
  const ks = (await keys()).filter((k) => typeof k === "string" && k.startsWith("lesson:")) as string[];
  const all = await Promise.all(ks.map((k) => get<SavedLesson>(k)));
  return all.filter((l): l is SavedLesson => !!l).sort((a, b) => b.createdAt - a.createdAt);
}

export const newLessonId = () => "mine-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------------------------------------------------------------- the learner

export type Profile = { name: string; level: Level };
const PROFILE = "studypilot.profile";

export function readProfile(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE) ?? "null");
    if (p && typeof p.name === "string" && ["child", "teen", "adult"].includes(p.level)) return p;
  } catch {}
  return null;
}
export function writeProfile(p: Profile) {
  try { localStorage.setItem(PROFILE, JSON.stringify(p)); } catch {}
}

export const LEVELS: { id: Level; label: string; ages: string }[] = [
  { id: "child", label: "Kid", ages: "6 to 11" },
  { id: "teen", label: "Teen", ages: "12 to 17" },
  { id: "adult", label: "Adult", ages: "18 and up" },
];
