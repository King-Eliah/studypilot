"use client";

import { useEffect, useState } from "react";
import Teacher from "@/components/Teacher";
import { createPresence, type Presence } from "@/components/TeacherOrb";

const STATES: { label: string; make: () => Presence; greet?: boolean; talk?: boolean }[] = [
  { label: "Resting", make: () => createPresence() },
  { label: "Talking", make: () => ({ ...createPresence(), mode: "speaking" }), talk: true },
  { label: "Writing up-left", make: () => ({ ...createPresence(), mode: "drawing", look: { x: -0.9, y: -0.7 }, reach: 1 }) },
  { label: "Writing left", make: () => ({ ...createPresence(), mode: "drawing", look: { x: -1, y: -0.1 }, reach: 1 }) },
  { label: "Asking", make: () => ({ ...createPresence(), mode: "listening" }) },
  { label: "Hello", make: () => createPresence(), greet: true },
];

export default function TeacherPreview() {
  const [ps] = useState(() => STATES.map((s) => s.make()));
  useEffect(() => {
    const id = setInterval(() => ps.forEach((p, i) => STATES[i].talk && (p.speak = Math.min(1, p.speak + 0.6 * Math.random()))), 120);
    return () => clearInterval(id);
  }, [ps]);
  return (
    <main style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20, padding: 20 }}>
      {STATES.map((s, i) => (
        <figure key={s.label} className="board-surface" style={{ position: "relative", aspectRatio: "4 / 3", margin: 0 }}>
          <Teacher presence={ps[i]} greet={s.greet} className="absolute" style={{ bottom: 0, right: "8%", height: "88%" }} />
          <figcaption className="absolute left-3 top-2 text-sm text-chalk-dim">{s.label}</figcaption>
        </figure>
      ))}
    </main>
  );
}
