"use client";

import { useEffect, useMemo, useRef } from "react";
import Board, { type BoardHandle } from "./Board";
import { createPresence } from "./TeacherOrb";
import Teacher from "./Teacher";
import type { BoardAction } from "@/lesson/types";

const HERO: BoardAction[] = [
  { kind: "write", text: "Learn how", x: 110, y: 370, size: 172, font: "title" },
  { kind: "write", text: "to learn.", x: 110, y: 560, size: 172, font: "title" },
  { kind: "path", d: "M 116 606 C 330 624, 560 600, 830 614", ink: "yellow", width: 9 },
  { kind: "write", text: "A teacher who draws, talks,", x: 116, y: 715, size: 54, ink: "blue" },
  { kind: "write", text: "and makes you think.", x: 116, y: 785, size: 54, ink: "blue" },
];

/** The hero: Sage writes the headline in chalk when the page opens. */
export function HeroBoard() {
  const presence = useMemo(() => createPresence(), []);
  const board = useRef<BoardHandle>(null);

  useEffect(() => {
    let alive = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!alive) return;
      if (reduced) board.current?.place(HERO);
      else setTimeout(() => alive && board.current?.run(HERO), 700);
    });
    return () => { alive = false; };
  }, []);

  return (
    <Board ref={board} presence={presence} home={{ x: 1304, y: 740 }}>
      <div className="absolute bottom-0" style={{ right: "5%", height: "70%", aspectRatio: "320 / 440" }}>
        <Teacher presence={presence} className="h-full w-full" />
      </div>
    </Board>
  );
}

const BARS: { label: string; rating: "High" | "Moderate" | "Low" }[] = [
  { label: "Testing yourself", rating: "High" },
  { label: "Spacing it out", rating: "High" },
  { label: "Explaining why", rating: "Moderate" },
  { label: "Mixing problem types", rating: "Moderate" },
  { label: "Highlighting", rating: "Low" },
  { label: "Rereading", rating: "Low" },
];

/** Dunlosky et al. (2013) utility ratings, drawn in chalk. */
export function MethodsBoard() {
  const board = useRef<BoardHandle>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const actions: BoardAction[] = [];
    BARS.forEach((b, i) => {
      const y = 150 + i * 118;
      const len = b.rating === "High" ? 760 : b.rating === "Moderate" ? 470 : 170;
      const ink = b.rating === "High" ? "yellow" : b.rating === "Moderate" ? "white" : "pink";
      actions.push({ kind: "write", text: b.label, x: 90, y: y + 16, size: 52 });
      actions.push({ kind: "path", d: `M 640 ${y} L ${640 + len} ${y + 2}`, ink, width: 40, rough: 0.5, opacity: 0.85 });
      actions.push({ kind: "write", text: b.rating.toLowerCase(), x: 676 + len, y: y + 14, size: 40, ink: "blue" });
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let done = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || done) return;
        done = true;
        document.fonts?.ready.then(() => (reduced ? board.current?.place(actions) : board.current?.run(actions)));
      },
      { threshold: 0.45 },
    );
    io.observe(wrap.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={wrap}>
      <Board ref={board} home={{ x: 1500, y: 860 }} />
    </div>
  );
}
