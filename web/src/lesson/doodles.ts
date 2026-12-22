// Small chalk drawings a scene can ask for by name. Authored in a 200 x 200 box, then scaled and
// moved into a free spot on the board by the layout engine. Absolute path commands only.

import type { BoardAction, Ink } from "./types";

export const DOODLES = [
  "sun", "cloud", "drop", "heart", "coin", "growth", "leaf", "bulb", "book", "clock",
  "star", "question", "globe", "pie", "plant", "magnifier", "target", "calendar",
] as const;
export type Doodle = (typeof DOODLES)[number];

type Part = { d: string; ink?: Ink; width?: number } | { text: string; x: number; y: number; size: number; ink?: Ink };

const ring = (cx: number, cy: number, r: number) => `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy}`;
const rays = (cx: number, cy: number, r1: number, r2: number, n: number, from = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (i * Math.PI * 2) / n;
    return `M ${(cx + r1 * Math.cos(a)).toFixed(0)} ${(cy + r1 * Math.sin(a)).toFixed(0)} L ${(cx + r2 * Math.cos(a)).toFixed(0)} ${(cy + r2 * Math.sin(a)).toFixed(0)}`;
  }).join(" ");

const ART: Record<Doodle, Part[]> = {
  sun: [{ d: ring(100, 100, 36), ink: "yellow", width: 6 }, { d: rays(100, 100, 52, 78, 8, 0.2), ink: "yellow", width: 5 }],
  cloud: [{ d: "M 45 135 C 15 135, 15 95, 48 95 C 48 58, 98 50, 108 84 C 120 62, 162 68, 156 102 C 186 102, 188 135, 158 135 Z", width: 5 }],
  drop: [
    { d: "M 100 28 C 92 50, 56 92, 56 125 C 56 152, 78 172, 100 172 C 122 172, 144 152, 144 125 C 144 92, 108 50, 100 28 Z", ink: "blue", width: 5 },
    { d: "M 78 124 C 78 140, 86 150, 98 153", ink: "blue", width: 4 },
  ],
  heart: [{ d: "M 100 165 C 40 122, 28 92, 40 64 C 54 36, 92 38, 100 72 C 108 38, 146 36, 160 64 C 172 92, 160 122, 100 165 Z", ink: "pink", width: 6 }],
  coin: [
    { d: ring(100, 100, 62), ink: "yellow", width: 6 },
    { d: ring(100, 100, 47), ink: "yellow", width: 3 },
    { text: "$", x: 100, y: 128, size: 80, ink: "yellow" },
  ],
  growth: [
    { d: "M 30 170 L 175 170", width: 4 },
    { d: "M 45 170 L 45 135 L 72 135 L 72 170 M 87 170 L 87 110 L 114 110 L 114 170 M 129 170 L 129 75 L 156 75 L 156 170", ink: "yellow", width: 5 },
    { d: "M 40 115 C 80 100, 115 70, 160 35 M 138 36 L 162 34 L 158 58", ink: "green", width: 5 },
  ],
  leaf: [
    { d: "M 40 162 C 38 85, 98 40, 168 38 C 168 112, 118 162, 40 162 Z", ink: "green", width: 5 },
    { d: "M 40 162 C 80 122, 112 90, 152 54 M 82 122 L 80 92 M 110 96 L 128 106", ink: "green", width: 3 },
  ],
  bulb: [
    { d: "M 72 124 C 44 104, 44 46, 100 40 C 156 46, 156 104, 128 124 L 126 142 L 74 142 Z", ink: "yellow", width: 5 },
    { d: "M 78 154 L 122 154 M 84 166 L 116 166", width: 4 },
    { d: rays(100, 82, 70, 90, 5, -Math.PI * 0.95), ink: "yellow", width: 4 },
  ],
  book: [
    { d: "M 100 62 C 76 46, 42 46, 26 56 L 26 152 C 42 142, 76 142, 100 156 C 124 142, 158 142, 174 152 L 174 56 C 158 46, 124 46, 100 62 Z", width: 5 },
    { d: "M 100 62 L 100 156 M 44 80 L 82 80 M 44 100 L 82 100 M 118 80 L 156 80 M 118 100 L 156 100", ink: "blue", width: 3 },
  ],
  clock: [
    { d: ring(100, 100, 68), width: 5 },
    { d: "M 100 100 L 100 56 M 100 100 L 132 116", ink: "yellow", width: 6 },
    { d: rays(100, 100, 56, 64, 12), width: 3 },
  ],
  star: [{ d: "M 100 28 L 120 80 L 174 82 L 132 116 L 147 170 L 100 139 L 53 170 L 68 116 L 26 82 L 80 80 Z", ink: "yellow", width: 5 }],
  question: [{ text: "?", x: 100, y: 160, size: 190, ink: "yellow" }],
  globe: [
    { d: ring(100, 100, 66), ink: "blue", width: 5 },
    { d: "M 34 100 C 50 124, 150 124, 166 100 M 40 72 C 70 84, 130 84, 160 72 M 40 128 C 70 140, 130 140, 160 128", ink: "blue", width: 3 },
    { d: "M 100 34 C 68 64, 68 136, 100 166 C 132 136, 132 64, 100 34", ink: "blue", width: 3 },
  ],
  pie: [
    { d: ring(100, 100, 66), width: 5 },
    { d: "M 100 34 L 100 166 M 34 100 L 166 100", width: 4 },
    { d: "M 108 44 L 156 92 M 108 66 L 136 94 M 124 44 L 160 80", ink: "yellow", width: 3 },
  ],
  plant: [
    { d: "M 62 130 L 138 130 L 128 176 L 72 176 Z", ink: "pink", width: 5 },
    { d: "M 100 130 C 98 100, 102 80, 100 50", ink: "green", width: 5 },
    { d: "M 100 92 C 74 92, 56 74, 54 54 C 78 54, 98 70, 100 92 M 100 74 C 122 72, 142 56, 146 36 C 120 36, 102 52, 100 74", ink: "green", width: 4 },
  ],
  magnifier: [{ d: ring(86, 86, 46), width: 6 }, { d: "M 120 120 L 168 168", ink: "yellow", width: 12 }],
  target: [
    { d: ring(100, 100, 66), ink: "pink", width: 5 },
    { d: ring(100, 100, 42), width: 4 },
    { d: ring(100, 100, 16), ink: "pink", width: 5 },
    { d: "M 100 100 L 172 38 M 152 36 L 174 36 L 172 58", ink: "yellow", width: 5 },
  ],
  calendar: [
    { d: "M 34 52 L 166 52 L 166 168 L 34 168 Z", width: 5 },
    { d: "M 34 84 L 166 84 M 66 40 L 66 64 M 134 40 L 134 64", width: 5 },
    { d: "M 56 110 L 76 110 M 92 110 L 112 110 M 128 110 L 148 110 M 56 140 L 76 140 M 92 140 L 112 140", ink: "yellow", width: 5 },
  ],
};

/** Scales and moves an absolute-command path (M L C Q A Z). */
function move(d: string, s: number, dx: number, dy: number) {
  const tokens = d.match(/[MLCQAZ]|-?\d*\.?\d+/g) ?? [];
  const out: string[] = [];
  let cmd = "";
  let args: number[] = [];
  const flush = () => {
    if (!cmd) return;
    if (cmd === "A") {
      for (let i = 0; i + 6 < args.length + 1; i += 7) {
        const [rx, ry, rot, la, sw, x, y] = args.slice(i, i + 7);
        out.push(`A ${(rx * s).toFixed(1)} ${(ry * s).toFixed(1)} ${rot} ${la} ${sw} ${(x * s + dx).toFixed(1)} ${(y * s + dy).toFixed(1)}`);
      }
    } else if (cmd === "Z") out.push("Z");
    else {
      const pts: string[] = [];
      for (let i = 0; i + 1 < args.length; i += 2) pts.push(`${(args[i] * s + dx).toFixed(1)} ${(args[i + 1] * s + dy).toFixed(1)}`);
      out.push(`${cmd} ${pts.join(", ")}`);
    }
    args = [];
  };
  for (const t of tokens) {
    if (/^[MLCQAZ]$/.test(t)) {
      flush();
      cmd = t;
    } else args.push(Number(t));
  }
  flush();
  return out.join(" ");
}

/** The doodle's actions, centred on (cx, cy) and `size` board units across. */
export function doodle(name: Doodle, cx: number, cy: number, size: number): BoardAction[] {
  const s = size / 200, dx = cx - 100 * s, dy = cy - 100 * s;
  return ART[name].map((p) =>
    "d" in p
      ? { kind: "path", d: move(p.d, s, dx, dy), ink: p.ink ?? "white", width: Math.max(2.5, (p.width ?? 5) * Math.sqrt(s)), rough: 0.9 }
      : { kind: "write", text: p.text, x: Math.round(p.x * s + dx), y: Math.round(p.y * s + dy), size: Math.round(p.size * s), ink: p.ink ?? "white", font: "title", anchor: "middle" },
  );
}
