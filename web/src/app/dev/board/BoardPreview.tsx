"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Board, { type BoardHandle } from "@/components/Board";
import { layoutLesson } from "@/lesson/blueprint";
import { topicById } from "@/lesson/topics";
import type { Lesson, Level } from "@/lesson/types";

export default function BoardPreview() {
  const q = useSearchParams();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  useEffect(() => {
    const t = topicById(q.get("topic") ?? "water-cycle");
    const level = (q.get("level") ?? "teen") as Level;
    t?.load?.().then((ls) => setLesson(layoutLesson(ls[level], { id: t.id, level })));
  }, [q]);
  if (!lesson) return null;
  return (
    <main className="grid grid-cols-2 gap-6 p-6" data-ready="1">
      {lesson.scenes.map((s) => (
        <figure key={s.id}>
          <Scene actions={[...(s.start ?? []), ...Object.values(s.cues).flat()]} />
          <figcaption className="mt-2 text-sm text-chalk-dim">{s.chapter}: {s.narration}</figcaption>
        </figure>
      ))}
    </main>
  );
}

function Scene({ actions }: { actions: Parameters<BoardHandle["place"]>[0] }) {
  const ref = useRef<BoardHandle>(null);
  useEffect(() => {
    document.fonts.ready.then(() => ref.current?.place(actions));
  }, [actions]);
  return (
    <div className="relative">
      <Board ref={ref} />
      {/* the teacher's corner, which must stay clear */}
      <div className="pointer-events-none absolute border-2 border-dashed border-red-400/60" style={{ left: "80%", top: "66.7%", right: 14, bottom: 14 }} />
    </div>
  );
}
