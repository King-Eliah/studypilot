"use client";

import { useEffect, useState } from "react";
import TeacherOrb, { createPresence, type Presence } from "@/components/TeacherOrb";
import type { Doodle } from "@/lesson/doodles";

const SHAPES: (Doodle | null)[] = [null, "heart", "drop", "pie", "bulb", "growth", "globe", "star", "question"];

export default function TeacherPreview() {
  const [ps] = useState<Presence[]>(() => SHAPES.map(() => createPresence()));
  const [cycle] = useState<Presence>(() => createPresence());
  useEffect(() => {
    const t1 = setTimeout(() => ps.forEach((p, i) => (p.shape = SHAPES[i])), 600);
    let k = 0;
    const id = setInterval(() => { k++; cycle.shape = SHAPES[k % SHAPES.length]; }, 2600);
    const talk = setInterval(() => ps.forEach((p, i) => i % 2 && (p.speak = Math.min(1, p.speak + 0.5 * Math.random()))), 120);
    return () => { clearTimeout(t1); clearInterval(id); clearInterval(talk); };
  }, [ps, cycle]);
  return (
    <main style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, padding: 20 }}>
      {SHAPES.map((sh, i) => (
        <figure key={i} className="board-surface" style={{ position: "relative", aspectRatio: "1", margin: 0 }}>
          <div style={{ position: "absolute", inset: "12%" }}><TeacherOrb presence={ps[i]} className="h-full w-full" /></div>
          <figcaption className="absolute left-3 top-2 text-sm text-chalk-dim">{sh ?? "ball"}</figcaption>
        </figure>
      ))}
      <figure className="board-surface" style={{ position: "relative", aspectRatio: "1", margin: 0 }}>
        <div style={{ position: "absolute", inset: "12%" }}><TeacherOrb presence={cycle} className="h-full w-full" /></div>
        <figcaption className="absolute left-3 top-2 text-sm text-chalk-dim">cycling</figcaption>
      </figure>
    </main>
  );
}
