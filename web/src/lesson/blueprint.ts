// A lesson blueprint is what Claude writes: chapters, narration and one board "block" per scene
// (a list of points, a cycle, a comparison...). Claude never picks pixel positions. layoutLesson()
// below turns a blueprint into board actions, so every lesson, built-in or generated, gets the same
// careful chalkboard layout, and the teacher's corner (x > 1280, y > 600) always stays clear.
//
// Narration uses markers {0}, {1}, ... placed just before the words where the board should draw the
// block's element with that index. Missing markers are filled in, so a blueprint can't stall a lesson.

import { z } from "zod";
import type { BoardAction, Ink, Lesson, Level, Scene } from "./types";
import { doodle, DOODLES, type Doodle } from "./doodles";

// ---------------------------------------------------------------- schema

const short = (what: string) => z.string().describe(what);

export const Block = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("title"),
    title: short("The big idea in 2 to 5 words"),
    subtitle: short("One short line under it, under 12 words"),
  }).describe("Opening or closing card. Elements: 0 = title, 1 = subtitle."),
  z.object({
    type: z.literal("points"),
    heading: short("Board heading, 2 to 5 words"),
    points: z.array(z.string()).describe("2 to 4 points, each under 9 words. Element i = point i."),
  }),
  z.object({
    type: z.literal("steps"),
    heading: short("Board heading, 2 to 5 words"),
    steps: z.array(z.string()).describe("2 to 5 steps in order, each under 8 words. Element i = step i."),
  }),
  z.object({
    type: z.literal("compare"),
    heading: short("Board heading, 2 to 5 words"),
    left: z.object({ label: short("1 to 3 words"), points: z.array(z.string()).describe("1 to 3 points, under 7 words each") }),
    right: z.object({ label: short("1 to 3 words"), points: z.array(z.string()).describe("1 to 3 points, under 7 words each") }),
  }).describe("Two things side by side. Elements: 0 = left column, 1 = right column."),
  z.object({
    type: z.literal("cycle"),
    heading: short("Board heading, 2 to 5 words"),
    stages: z.array(z.string()).describe("3 to 5 stages that loop back to the first, 1 to 3 words each. Element i = stage i and its arrow."),
  }),
  z.object({
    type: z.literal("term"),
    term: short("The word or phrase being defined, 1 to 4 words"),
    definition: short("Plain definition, under 18 words"),
    example: short("One concrete example, under 14 words"),
  }).describe("A key word. Elements: 0 = term, 1 = definition, 2 = example."),
  z.object({
    type: z.literal("bars"),
    heading: short("Board heading, 2 to 5 words"),
    bars: z
      .array(
        z.object({
          label: short("1 to 4 words"),
          value: z.number().describe("Bar length from 0 to 100"),
          display: short("What to write after the bar, e.g. '71%' or 'high', under 10 characters"),
        }),
      )
      .describe("2 to 5 bars. Element i = bar i."),
  }),
  z.object({
    type: z.literal("equation"),
    heading: short("Board heading, 2 to 5 words"),
    lines: z.array(z.string()).describe("1 to 4 lines of working, each under 28 characters, plain text (use x, /, ^, =). The last line is boxed. Element i = line i."),
  }),
  z.object({
    type: z.literal("timeline"),
    heading: short("Board heading, 2 to 5 words"),
    events: z
      .array(z.object({ label: short("When, or the event name, 1 to 3 words"), detail: short("Under 7 words") }))
      .describe("2 to 5 events in order. Element i = event i."),
  }),
  z.object({
    type: z.literal("slide"),
    page: z.number().describe("Which uploaded slide to pin on the board (1-based page number)"),
    caption: short("Under 8 words, written under the slide"),
    points: z.array(z.string()).describe("1 to 3 points explaining the slide, under 7 words each"),
  }).describe("Only when the learner uploaded slides. Elements: 0 = the slide, then 1.. = points."),
]);
export type Block = z.infer<typeof Block>;

export const LessonBlueprint = z.object({
  title: short("Lesson title, under 7 words"),
  summary: short("One sentence a learner reads before starting, under 22 words"),
  scenes: z
    .array(
      z.object({
        chapter: short("2 to 4 words for the chapter rail"),
        narration: z
          .string()
          .describe(
            "What the teacher says, 2 to 4 short spoken sentences. Put {0}, {1}... just before the words where each element of the block should appear on the board. Every element index must appear once.",
          ),
        block: Block,
        doodle: z
          .enum(DOODLES)
          .optional()
          .describe("Optional small chalk drawing for this scene, when one fits the idea. Not used with compare or slide blocks."),
      }),
    )
    .describe("5 to 8 scenes. Open with a hook, end with a recap."),
  quiz: z
    .array(
      z.object({
        q: short("A recall question, answerable from the lesson"),
        answer: short("The full answer in one or two sentences"),
        keywords: z.array(z.string()).describe("2 to 5 lowercase words or short stems; any one of them in the learner's answer counts as right"),
      }),
    )
    .describe("Exactly 3 questions"),
});
export type LessonBlueprint = z.infer<typeof LessonBlueprint>;

/** Pictures for slide blocks, by 1-based page number. */
export type SlideImages = Record<number, { src: string; w: number; h: number }>;

// ---------------------------------------------------------------- measuring

const GLYPH = { hand: 0.45, title: 0.48 };
type Font = "hand" | "title";
const textW = (t: string, size: number, font: Font = "hand") => t.length * size * GLYPH[font];

/** How far right a line may run: the teacher's corner is off limits. */
const rightEdge = (baseline: number) => (baseline > 585 ? 1250 : 1490);

type Line = { text: string; y: number };

/** Greedy word wrap. maxW caps the width; the corner rule can make lines lower down narrower. */
function wrap(text: string, size: number, x: number, y: number, lh: number, maxW: number, font: Font = "hand", middle = false): Line[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: Line[] = [];
  let cur = "";
  for (const w of words) {
    const yy = y + lines.length * lh;
    const limit = Math.min(maxW, (rightEdge(yy) - x) * (middle ? 2 : 1));
    const tryLine = cur ? cur + " " + w : w;
    if (cur && textW(tryLine, size, font) > limit) {
      lines.push({ text: cur, y: yy });
      cur = w;
    } else cur = tryLine;
  }
  if (cur) lines.push({ text: cur, y: y + lines.length * lh });
  return lines;
}

/** Largest size (down to min) at which text fits on one line of width w. */
const fit = (text: string, max: number, w: number, font: Font, min = 30) =>
  Math.max(min, Math.min(max, Math.floor(w / Math.max(1, text.length * GLYPH[font]))));

const write = (text: string, x: number, y: number, size: number, ink: Ink = "white", font: Font = "hand", anchor: "start" | "middle" = "start"): BoardAction => ({
  kind: "write", text, x: Math.round(x), y: Math.round(y), size: Math.round(size), ink, font, anchor,
});
const path = (d: string, ink: Ink = "white", width = 5, extra: Partial<Extract<BoardAction, { kind: "path" }>> = {}): BoardAction => ({
  kind: "path", d, ink, width, ...extra,
});
const r = (n: number) => Math.round(n);
const circle = (cx: number, cy: number, rad: number) =>
  `M ${r(cx - rad)} ${r(cy)} a ${r(rad)} ${r(rad)} 0 1 0 ${r(rad * 2)} 0 a ${r(rad)} ${r(rad)} 0 1 0 ${r(-rad * 2)} 0`;
/** A hand-drawn underline that wobbles slightly. */
const underline = (x1: number, x2: number, y: number) =>
  `M ${r(x1)} ${r(y)} C ${r(x1 + (x2 - x1) * 0.3)} ${r(y + 8)}, ${r(x1 + (x2 - x1) * 0.65)} ${r(y - 6)}, ${r(x2)} ${r(y + 3)}`;

// ---------------------------------------------------------------- layout

const SCALE: Record<Level, number> = { child: 1.1, teen: 1, adult: 0.94 };
const INKS: Ink[] = ["yellow", "blue", "pink", "white"];

type Laid = { start: BoardAction[]; elements: BoardAction[][] };

function heading(text: string, k: number): BoardAction[] {
  const size = fit(text, 84 * k, 1150, "title", 52);
  const w = Math.min(1150, textW(text, size, "title"));
  return [write(text, 120, 150, size, "white", "title"), path(underline(122, 122 + w, 182), "yellow", 6)];
}

/** Lays out a column of items (points or steps), shrinking the type until it fits above y 830. */
function column(items: string[], k: number, opts: { numbered: boolean; x?: number; top?: number; maxW?: number }): BoardAction[][] {
  // lay out once to measure, then again lower down so short lists sit in the middle of the board
  const first = columnAt(items, k, opts);
  const slack = 830 - first.bottom;
  if (slack < 60 || opts.top !== undefined) return first.elements;
  return columnAt(items, k, { ...opts, top: 290 + slack * 0.38 }).elements;
}

function columnAt(items: string[], k: number, opts: { numbered: boolean; x?: number; top?: number; maxW?: number }) {
  const x0 = opts.x ?? 120;
  const tx = x0 + (opts.numbered ? 100 : 72);
  for (let size = 64 * k; ; size -= 3) {
    const lh = size * 1.2, gap = size * 0.62;
    let y = (opts.top ?? 290) + size * 0.3;
    const out: BoardAction[][] = [];
    let prevMark: number | null = null;
    for (let i = 0; i < items.length; i++) {
      const lines = wrap(items[i], size, tx, y, lh, opts.maxW ?? 1300);
      const el: BoardAction[] = [];
      const markY = y - size * 0.32;
      if (opts.numbered) {
        const rad = size * 0.52;
        if (prevMark !== null) el.push(path(`M ${r(x0 + 40)} ${r(prevMark + rad + 8)} L ${r(x0 + 40)} ${r(markY - rad - 8)}`, "white", 3, { opacity: 0.5, rough: 0.6 }));
        el.push(path(circle(x0 + 40, markY, rad), "yellow", 4, { rough: 0.9 }));
        el.push(write(String(i + 1), x0 + 40, y - size * 0.06, size * 0.78, "yellow", "title", "middle"));
        prevMark = markY;
      } else {
        el.push(path(`M ${r(x0 + 18)} ${r(markY)} L ${r(x0 + 44)} ${r(markY - 2)}`, "yellow", 7, { rough: 0.5 }));
      }
      for (const l of lines) el.push(write(l.text, tx, l.y, size));
      out.push(el);
      y = lines[lines.length - 1].y + lh + gap;
    }
    const bottom = y - lh - gap + size * 0.3;
    if (bottom <= 840 || size <= 30) return { elements: out, bottom };
  }
}

function layoutBlock(b: Block, k: number, images: SlideImages, dd?: Doodle): Laid {
  const laid = place(b, k, images, !!dd);
  if (!dd) return laid;
  // the doodle goes in the space each block leaves free, and is drawn with the first element
  const spot: Partial<Record<Block["type"], [number, number, number]>> = {
    title: [700, 200, 190],
    points: [1250, 420, 300],
    steps: [1250, 420, 300],
    term: [1270, 400, 300],
    cycle: [700, 548, 170],
    equation: [1260, 420, 280],
    bars: [1360, 190, 150],
    timeline: [1360, 190, 150],
  };
  const at = spot[b.type];
  if (at && laid.elements.length) laid.elements[0] = [...laid.elements[0], ...doodle(dd, ...at)];
  return laid;
}

function place(b: Block, k: number, images: SlideImages, hasDoodle: boolean): Laid {
  const narrow = hasDoodle ? 930 : 1300;
  switch (b.type) {
    case "title": {
      const size = fit(b.title, 150 * k, 1180, "title", 64);
      const w = Math.min(1180, textW(b.title, size, "title"));
      const ty = hasDoodle ? 470 : 420;
      const sub = wrap(b.subtitle, 58 * k, 700, ty + 130, 70 * k, 1100, "hand", true);
      return {
        start: [],
        elements: [
          [write(b.title, 700, ty, size, "white", "title", "middle"), path(underline(700 - w / 2, 700 + w / 2, ty + 38), "yellow", 7)],
          sub.map((l) => write(l.text, 700, l.y, 58 * k, "blue", "hand", "middle")),
        ],
      };
    }
    case "points":
      return { start: heading(b.heading, k), elements: column(b.points.slice(0, 4), k, { numbered: false, maxW: narrow }) };
    case "steps":
      return { start: heading(b.heading, k), elements: column(b.steps.slice(0, 5), k, { numbered: true, maxW: narrow }) };
    case "compare": {
      const most = Math.max(b.left.points.length, b.right.points.length, 1);
      const down = (3 - Math.min(3, most)) * 55 + 30;
      const side = (s: { label: string; points: string[] }, cx: number, ink: Ink) => {
        const size = fit(s.label, 72 * k, 560, "title", 40);
        const lw = textW(s.label, size, "title");
        const el: BoardAction[] = [write(s.label, cx, 310 + down, size, ink, "title", "middle"), path(underline(cx - lw / 2, cx + lw / 2, 338 + down), ink, 5)];
        const ps = 54 * k, lh = ps * 1.2;
        let y = 430 + down;
        for (const p of s.points.slice(0, 3)) {
          el.push(path(`M ${r(cx - 330)} ${r(y - ps * 0.32)} L ${r(cx - 306)} ${r(y - ps * 0.34)}`, ink, 6, { rough: 0.5 }));
          const lines = wrap(p, ps, cx - 290, y, lh, 600);
          for (const l of lines) el.push(write(l.text, cx - 290, l.y, ps));
          y = lines[lines.length - 1].y + lh + ps * 0.5;
        }
        return el;
      };
      return {
        start: [...heading(b.heading, k), path("M 800 240 C 796 420, 804 600, 800 820", "white", 3, { opacity: 0.55, rough: 0.7 })],
        elements: [side(b.left, 450, "yellow"), side(b.right, 1150, "pink")],
      };
    }
    case "cycle": {
      const st = b.stages.slice(0, 5);
      const n = Math.max(1, st.length);
      const cx = 700, cy = 548;
      const ang = (i: number) => ((-90 + (i * 360) / n) * Math.PI) / 180;
      const size = 52 * k, lh = size * 1.12;
      const RX = 270, RY = 170;
      const elements = st.map((s, i) => {
        const a = ang(i);
        // labels sit outside the ring, pushed further out at the sides where text is wide
        const px = cx + (RX + 60 + Math.abs(Math.cos(a)) * 150) * Math.cos(a), py = cy + (RY + 70) * Math.sin(a);
        const lines = wrap(s, size, px, 0, lh, 330, "hand", true);
        const y0 = py - ((lines.length - 1) * lh) / 2 + size * 0.32;
        const el: BoardAction[] = lines.map((l, j) => write(l.text, px, y0 + j * lh, size, INKS[i % 3], "hand", "middle"));
        if (n > 1) {
          // an arrow along the inner ring to the next stage
          const gap = Math.min(0.42, Math.PI / n - 0.12);
          const a1 = a + gap, a2 = ang(i + 1) - gap + (i + 1 === n ? Math.PI * 2 : 0);
          const pts: string[] = [];
          for (let t = 0; t <= 28; t++) {
            const aa = a1 + ((a2 - a1) * t) / 28;
            pts.push(`${r(cx + RX * Math.cos(aa))} ${r(cy + RY * Math.sin(aa))}`);
          }
          const ex = cx + RX * Math.cos(a2), ey = cy + RY * Math.sin(a2);
          const tx = -RX * Math.sin(a2), ty = RY * Math.cos(a2);
          const L = Math.hypot(tx, ty) || 1;
          const ux = tx / L, uy = ty / L;
          const head = `M ${r(ex - ux * 26 - uy * 15)} ${r(ey - uy * 26 + ux * 15)} L ${r(ex)} ${r(ey)} L ${r(ex - ux * 26 + uy * 15)} ${r(ey - uy * 26 - ux * 15)}`;
          el.push(path(`M ${pts.join(" L ")}`, "white", 4, { rough: 0.35, opacity: 0.85 }), path(head, "white", 4, { rough: 0.3 }));
        }
        return el;
      });
      return { start: heading(b.heading, k), elements };
    }
    case "term": {
      const size = fit(b.term, 124 * k, hasDoodle ? 950 : 1150, "title", 60);
      const w = Math.min(1150, textW(b.term, size, "title"));
      const ds = 62 * k, dlh = ds * 1.2;
      const def = wrap(b.definition, ds, 120, 450, dlh, narrow);
      const es = 52 * k;
      const exY = def[def.length - 1].y + dlh + 36;
      const ex = wrap("For example: " + b.example, es, 120, exY, es * 1.2, narrow);
      return {
        start: [],
        elements: [
          [write(b.term, 120, 300, size, "yellow", "title"), path(underline(122, 122 + w, 335), "yellow", 6)],
          def.map((l) => write(l.text, 120, l.y, ds)),
          ex.map((l) => write(l.text, 120, l.y, es, "blue")),
        ],
      };
    }
    case "bars": {
      const bars = b.bars.slice(0, 5);
      const step = Math.min(130, 520 / Math.max(1, bars.length));
      const top = 310 + (520 - bars.length * step) * 0.42;
      const elements = bars.map((bar, i) => {
        const y = top + i * step + step * 0.3;
        const ls = fit(bar.label, 54 * k, 450, "hand", 30);
        const len = Math.max(24, (Math.min(100, Math.max(0, bar.value)) / 100) * 520);
        const ink = INKS[i % 4];
        return [
          write(bar.label, 120, y, ls),
          path(`M 600 ${r(y - 16)} L ${r(600 + len)} ${r(y - 18)}`, ink, 26, { rough: 0.7 }),
          write(bar.display, 600 + len + 28, y, 48 * k, ink),
        ];
      });
      return { start: heading(b.heading, k), elements };
    }
    case "equation": {
      const lines = b.lines.slice(0, 4);
      const longest = Math.max(...lines.map((l) => l.length), 1);
      const size = Math.min(84 * k, Math.floor((hasDoodle ? 880 : 1100) / (longest * GLYPH.hand)));
      const step = Math.min(135, 480 / Math.max(1, lines.length));
      const top = 330 + (480 - lines.length * step) * 0.42;
      const elements = lines.map((l, i) => {
        const y = top + i * step;
        const el: BoardAction[] = [write(l, 200, y, size, i === lines.length - 1 ? "yellow" : "white")];
        if (i === lines.length - 1 && lines.length > 1) {
          const w = textW(l, size);
          el.push(path(`M 172 ${r(y - size * 0.95)} L ${r(228 + w)} ${r(y - size * 0.98)} L ${r(230 + w)} ${r(y + size * 0.4)} L 170 ${r(y + size * 0.42)} Z`, "yellow", 4, { rough: 1 }));
        }
        return el;
      });
      return { start: heading(b.heading, k), elements };
    }
    case "timeline": {
      const ev = b.events.slice(0, 5);
      const n = ev.length;
      const span = 1040;
      const gapX = n > 1 ? span / (n - 1) : 0;
      const colW = n > 1 ? Math.min(300, gapX - 24) : 500;
      const elements = ev.map((e, i) => {
        const x = n > 1 ? 180 + i * gapX : 700;
        const ls = fit(e.label, 54 * k, colW, "hand", 30);
        const ds = 42 * k;
        const det = wrap(e.detail, ds, x, 545, ds * 1.2, colW, "hand", true);
        return [
          path(`M ${r(x)} 452 L ${r(x + 1)} 490`, "yellow", 6, { rough: 0.4 }),
          write(e.label, x, 420, ls, "yellow", "hand", "middle"),
          ...det.map((l) => write(l.text, x, l.y, ds, "white", "hand", "middle")),
        ];
      });
      return { start: [...heading(b.heading, k), path(`M 130 470 C 500 466, 900 476, 1250 468`, "white", 4, { rough: 0.7 })], elements };
    }
    case "slide": {
      const img = images[b.page];
      const boxW = 780, boxH = 470;
      let w = boxW, h = boxH;
      if (img) {
        const ar = img.w / Math.max(1, img.h);
        if (ar >= boxW / boxH) h = boxW / ar;
        else w = boxH * ar;
      }
      const x = 120 + (boxW - w) / 2, y = 225;
      const cap = wrap(b.caption, 38 * k, x + w / 2, y + h + 70, 46 * k, boxW, "hand", true);
      const first: BoardAction[] = img
        ? [{ kind: "image", href: img.src, x: r(x), y: r(y), w: r(w), h: r(h), tilt: -1.2 }]
        : [path(`M ${r(x)} ${r(y)} L ${r(x + w)} ${r(y + 2)} L ${r(x + w - 2)} ${r(y + h)} L ${r(x + 2)} ${r(y + h - 2)} Z`, "white", 4, { rough: 1.2 }), write(`Slide ${b.page}`, x + w / 2, y + h / 2 + 20, 72, "white", "title", "middle")];
      first.push(...cap.map((l) => write(l.text, x + w / 2, l.y, 38 * k, "blue", "hand", "middle")));
      const pts = column(b.points.slice(0, 3), k * 0.82, { numbered: false, x: 930, top: 250, maxW: 520 });
      return { start: [], elements: [first, ...pts] };
    }
  }
}

/** Makes sure every element index has exactly one marker, and drops markers that point nowhere. */
export function normaliseNarration(narration: string, n: number): string {
  const seen = new Set<number>();
  let s = narration.replace(/\{(\w+)\}/g, (m, key: string) => {
    const i = Number(key);
    if (!/^\d+$/.test(key) || i >= n || seen.has(i)) return "";
    seen.add(i);
    return `{${i}}`;
  });
  s = s.replace(/\s{2,}/g, " ").trim();
  const missing = [...Array(n).keys()].filter((i) => !seen.has(i));
  if (!missing.length) return s;
  const starts = [0];
  for (const m of s.matchAll(/[.!?]["')]?\s+/g)) starts.push((m.index ?? 0) + m[0].length);
  const inserts = missing.map((i) => ({ at: starts[Math.min(starts.length - 1, Math.floor((i * starts.length) / n))], i }));
  inserts.sort((a, b) => b.at - a.at || b.i - a.i);
  for (const { at, i } of inserts) s = s.slice(0, at) + `{${i}}` + s.slice(at);
  return s;
}

export function layoutLesson(bp: LessonBlueprint, opts: { id: string; level: Level; images?: SlideImages }): Lesson {
  const k = SCALE[opts.level];
  const scenes: Scene[] = bp.scenes.slice(0, 9).map((sc, si) => {
    const laid = layoutBlock(sc.block, k, opts.images ?? {}, sc.block.type === "compare" || sc.block.type === "slide" ? undefined : sc.doodle);
    let narration = normaliseNarration(sc.narration, laid.elements.length);
    let start = laid.start;
    // a chapter that opens on a title shouldn't leave the board blank while Sage reads the first
    // sentence: draw the title straight away and move the remaining cues down by one
    if (!start.length && laid.elements.length > 1 && !narration.startsWith("{0}")) {
      start = laid.elements[0];
      laid.elements = laid.elements.slice(1);
      narration = narration.replace("{0}", "").replace(/\{(\d+)\}/g, (_, n: string) => `{${Number(n) - 1}}`).replace(/\s{2,}/g, " ");
    }
    const cues: Record<string, BoardAction[]> = {};
    laid.elements.forEach((el, i) => (cues[String(i)] = el));
    return {
      id: `s${si}`,
      chapter: sc.chapter,
      narration,
      start,
      shape: sc.doodle ?? undefined,
      cues,
    };
  });
  return {
    id: opts.id,
    title: bp.title,
    summary: bp.summary,
    level: opts.level,
    scenes,
    quiz: bp.quiz.slice(0, 3).map((q) => ({ q: q.q, answer: q.answer, keywords: q.keywords.map((w) => w.toLowerCase().trim()).filter(Boolean) })),
  };
}
