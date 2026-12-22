"use client";

// Asking Sage for a lesson: read a slide deck in the browser, send it (or a topic) to /api/lesson,
// save what comes back with its class, and walk into the classroom.

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { LessonBlueprint, SlideImages } from "@/lesson/blueprint";
import { readSlides, slideKind, type ParsedDeck } from "@/lesson/slides";
import { newLessonId, saveLesson, type Profile } from "@/lesson/store";

export type Job =
  | { step: "reading"; file: string; done: number; total: number }
  | { step: "writing"; what: string; started: number }
  | { step: "error"; message: string; retry?: () => void };

export function useLessonWriter(profile: Profile) {
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);

  const write = useCallback(
    async (req: { topic?: string; deck?: ParsedDeck; classId: string | (() => Promise<string>) }) => {
      const what = req.deck ? req.deck.file : req.topic!;
      setJob({ step: "writing", what, started: Date.now() });
      try {
        const res = await fetch("/api/lesson", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            level: profile.level,
            name: profile.name || undefined,
            topic: req.topic || undefined,
            file: req.deck?.file,
            slides: req.deck?.slides.map((s) => ({ page: s.page, text: s.text, image: s.image?.src.split(",")[1] })),
          }),
        });
        const data = await res.json().catch(() => ({ error: "Sage's lesson writer didn't answer." }));
        if (!res.ok) throw new Error(data.error ?? "Sage couldn't write that lesson.");
        const bp = data.blueprint as LessonBlueprint;
        const used = new Set(bp.scenes.flatMap((s) => (s.block.type === "slide" ? [s.block.page] : [])));
        const images: SlideImages = {};
        for (const s of req.deck?.slides ?? []) if (s.image && used.has(s.page)) images[s.page] = s.image;
        // a new class is only made once the lesson exists, so a failed request leaves no empty class
        const classId = typeof req.classId === "string" ? req.classId : await req.classId();
        const id = newLessonId();
        await saveLesson({
          id,
          title: bp.title,
          summary: bp.summary,
          level: profile.level,
          source: req.deck ? { kind: "slides", file: req.deck.file, pages: req.deck.slides.length } : { kind: "topic", topic: req.topic! },
          blueprint: bp,
          images,
          createdAt: Date.now(),
          classId,
        });
        router.push(`/lesson/${id}`);
      } catch (e) {
        setJob({ step: "error", message: (e as Error).message, retry: () => write(req) });
      }
    },
    [profile, router],
  );

  const readFile = useCallback(async (files: FileList | null): Promise<ParsedDeck | null> => {
    const file = files?.[0];
    if (!file) return null;
    if (!slideKind(file)) {
      setJob({ step: "error", message: "Sage can read PDF and PowerPoint (.pptx) files. Save older .ppt files as .pptx or PDF first." });
      return null;
    }
    setJob({ step: "reading", file: file.name, done: 0, total: 1 });
    try {
      const d = await readSlides(file, (done, total) => setJob({ step: "reading", file: file.name, done, total }));
      if (!d.slides.some((s) => s.text.trim() || s.image)) throw new Error("Sage couldn't find anything to read in that file.");
      setJob(null);
      return d;
    } catch (e) {
      setJob({ step: "error", message: (e as Error).message || "Sage couldn't open that file." });
      return null;
    }
  }, []);

  return { job, setJob, write, readFile };
}
