"use client";

import { useMemo } from "react";
import { INK, roughen } from "../Board";
import { doodle, type Doodle } from "@/lesson/doodles";

/** A chalk doodle as a small picture. It redraws itself when an ancestor with .redraw is hovered. */
export default function ChalkArt({ name, className }: { name: Doodle; className?: string }) {
  const parts = useMemo(
    () => doodle(name, 100, 100, 176).map((a, i) => (a.kind === "path" ? { ...a, d: roughen(a.d, a.width ?? 5, 0.8, i * 7 + 3) } : a)),
    [name],
  );
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      {parts.map((a, i) =>
        a.kind === "path" ? (
          <path key={i} d={a.d} pathLength={1} className="chalk-line" fill="none" stroke={INK[a.ink ?? "white"]} strokeWidth={(a.width ?? 5) * 0.9} strokeLinecap="round" strokeLinejoin="round" />
        ) : a.kind === "write" ? (
          <text key={i} x={a.x} y={a.y} fontSize={a.size} textAnchor="middle" fill={INK[a.ink ?? "white"]} style={{ fontFamily: "var(--font-chalk)", fontWeight: 700 }}>
            {a.text}
          </text>
        ) : null,
      )}
    </svg>
  );
}

export const chalkArtCss = `.chalk-line{stroke-dasharray:1 1;stroke-dashoffset:0}
.redraw:hover .chalk-line,.redraw:focus-visible .chalk-line{animation:redraw 1.1s ease-in-out}
@keyframes redraw{0%{stroke-dashoffset:1}100%{stroke-dashoffset:0}}`;
