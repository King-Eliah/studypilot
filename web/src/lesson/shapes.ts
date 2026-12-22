"use client";

// Turns a chalk doodle into a cloud of target points for Sage's particles. Each doodle is drawn on
// a small offscreen canvas, stroke by stroke, and particles are scattered over the inked pixels,
// keeping the colour of the stroke they landed on. Results are cached per doodle and count.

import { doodle, type Doodle } from "./doodles";
import type { Ink } from "./types";

export type ShapePoints = { pos: Float32Array; col: Float32Array };

const INK_RGB: Record<Ink, [number, number, number]> = {
  white: [0.93, 0.92, 0.88],
  yellow: [0.96, 0.84, 0.42],
  pink: [0.96, 0.64, 0.75],
  blue: [0.58, 0.83, 0.95],
  green: [0.62, 0.86, 0.6],
};

const cache = new Map<string, ShapePoints>();
const S = 200;

export function shapePoints(name: Doodle, n: number): ShapePoints {
  const key = `${name}:${n}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  // every inked pixel, with the colour of the stroke it belongs to
  const px: number[] = [];
  const pc: Ink[] = [];
  for (const a of doodle(name, 100, 100, 168)) {
    ctx.clearRect(0, 0, S, S);
    ctx.strokeStyle = ctx.fillStyle = "#fff";
    ctx.lineCap = ctx.lineJoin = "round";
    if (a.kind === "path") {
      ctx.lineWidth = Math.max(12, (a.width ?? 5) * 2.4);
      ctx.stroke(new Path2D(a.d));
    } else if (a.kind === "write") {
      ctx.font = `700 ${a.size}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(a.text, a.x, a.y);
    } else continue;
    const data = ctx.getImageData(0, 0, S, S).data;
    for (let i = 0; i < S * S; i++) {
      if (data[i * 4 + 3] > 120) {
        px.push(i);
        pc.push(("ink" in a && a.ink) || "white");
      }
    }
  }

  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const j = px.length ? Math.floor(Math.random() * px.length) : 0;
    const p = px[j] ?? (S * S) / 2 + S / 2;
    const x = (p % S) + Math.random() - 0.5;
    const y = Math.floor(p / S) + Math.random() - 0.5;
    pos[i * 3] = ((x - 100) / 100) * 1.08;
    pos[i * 3 + 1] = (-(y - 100) / 100) * 1.08;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
    const c = INK_RGB[pc[j] ?? "white"];
    col.set(c, i * 3);
  }
  const out = { pos, col };
  cache.set(key, out);
  return out;
}
