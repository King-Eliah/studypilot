"use client";

import { useMemo } from "react";
import { INK } from "../Board";
import type { Ink } from "@/lesson/types";

/** A loop scribbled around whatever it sits in, the way a teacher circles the right answer. */
export default function ChalkCircle({ show, seed = 1, color = "white", width = 2.6, pad = "-14% -10%" }: { show: boolean; seed?: number; color?: Ink; width?: number; pad?: string }) {
  const d = useMemo(() => {
    // one and a bit turns of a wobbly ellipse, starting top-left and overshooting
    let r = seed * 9301 + 49297;
    const rand = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    const pts: string[] = [];
    const start = -2.3 + rand() * 0.4;
    const turns = Math.PI * 2 + 0.55 + rand() * 0.3;
    for (let k = 0; k <= 40; k++) {
      const a = start + (turns * k) / 40;
      const wob = 1 + (rand() - 0.5) * 0.05 + (k / 40) * 0.04;
      pts.push(`${(50 + Math.cos(a) * 48 * wob).toFixed(1)} ${(50 + Math.sin(a) * 46 * wob).toFixed(1)}`);
    }
    return "M " + pts.join(" L ");
  }, [seed]);
  if (!show) return null;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute overflow-visible" style={{ inset: pad, width: "auto", height: "auto" }}>
      <path d={d} pathLength={1} className="chalk-draw" fill="none" stroke={INK[color]} strokeWidth={width} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ ["--dur" as string]: ".55s", opacity: 0.9 }} />
    </svg>
  );
}

/** Tally marks: one stroke per question, the ones you remembered in yellow. */
export function Tally({ score, of }: { score: number; of: number }) {
  return (
    <svg width={of * 11 + 6} height="26" viewBox={`0 0 ${of * 11 + 6} 26`} aria-label={`Remembered ${score} of ${of}`} role="img">
      {Array.from({ length: of }, (_, i) => (
        <path key={i} d={`M ${6 + i * 11} 4 L ${4 + i * 11} 23`} stroke={i < score ? INK.yellow : "rgba(238,235,225,.25)"} strokeWidth="3" strokeLinecap="round" />
      ))}
    </svg>
  );
}
