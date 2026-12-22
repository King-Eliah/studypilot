"use client";

// The chalkboard. Actions (write a line, draw a path) are queued and drawn one after another by a
// chalk nib that flies out from the teacher, sheds dust as it draws, and flies home when it's done.
// Coordinates are 1600 x 900 board units. Strokes are roughened with rough.js and masked with a grain
// texture so they read as chalk, not vector lines.

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import gsap from "gsap";
import rough from "roughjs";
import type { BoardAction, Ink } from "@/lesson/types";
import type { Presence } from "./TeacherOrb";

export const INK: Record<Ink, string> = {
  white: "#eeebe1",
  yellow: "#f4d66a",
  pink: "#f4a3c0",
  blue: "#94d3f2",
  green: "#a9dc9b",
};

export type BoardHandle = {
  run: (actions: BoardAction[]) => void;
  clear: (animated?: boolean) => Promise<void>;
  /** Draw these instantly (used when jumping to a chapter). */
  place: (actions: BoardAction[]) => void;
  pause: () => void;
  resume: () => void;
};

type Item = { key: number; action: BoardAction; instant: boolean };
type Nib = { x: number; y: number; drawing: boolean; visible: boolean };

const W = 1600, H = 900;

function grainTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const r = Math.random();
    // mostly solid chalk, with pits and a few bare spots
    const v = r < 0.1 ? 40 + Math.random() * 90 : r < 0.25 ? 170 + Math.random() * 50 : 235 + Math.random() * 20;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

const gen = rough.generator();
export function roughen(d: string, width: number, roughness: number, seed: number) {
  try {
    const drawable = gen.path(d, {
      roughness,
      bowing: 0.8,
      disableMultiStroke: true,
      preserveVertices: true,
      strokeWidth: width,
      seed,
      curveFitting: 0.98,
    });
    return gen.toPaths(drawable).map((p) => p.d).join(" ");
  } catch {
    return d;
  }
}

export default function Board({
  ref,
  presence,
  home = { x: 1450, y: 770 },
  rate = 1,
  onIdle,
  children,
  height = H,
}: {
  /** Board height in board units (the width is always 1600). Shorter boards suit page headers. */
  height?: number;
  ref?: Ref<BoardHandle>;
  presence?: Presence;
  home?: { x: number; y: number };
  rate?: number;
  onIdle?: () => void;
  children?: React.ReactNode;
}) {
  const uid = "b" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [items, setItems] = useState<Item[]>([]);
  const [grain, setGrain] = useState<string | null>(null);
  const queue = useRef<Item[]>([]);
  const running = useRef(false);
  const keyRef = useRef(0);
  const inkLayer = useRef<SVGGElement>(null);
  const nibRef = useRef<SVGGElement>(null);
  const nib = useRef<Nib>({ x: home.x, y: home.y, drawing: false, visible: false });
  const dustCanvas = useRef<HTMLCanvasElement>(null);
  const homeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rateRef = useRef(rate);
  rateRef.current = rate;
  // when drawings pile up behind the voice, draw faster to catch up
  const speed = useCallback(() => rateRef.current * (1 + Math.min(queue.current.length, 4) * 0.45), []);
  const presenceRef = useRef(presence);
  presenceRef.current = presence;
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => setGrain(grainTexture()), []);

  const renderNib = useCallback(() => {
    const n = nib.current;
    const el = nibRef.current;
    if (el) {
      el.setAttribute("transform", `translate(${n.x} ${n.y})`);
      el.style.opacity = n.visible ? "1" : "0";
    }
    const p = presenceRef.current;
    if (p) {
      // eyes follow the nib, relative to where the teacher sits
      p.look.x = Math.max(-1, Math.min(1, (n.x - home.x) / 700));
      p.look.y = Math.max(-1, Math.min(1, (n.y - home.y) / 500));
      p.reach = n.visible ? 1 : 0;
    }
  }, [home.x, home.y]);

  const flyTo = useCallback(
    (x: number, y: number, dur = 0.28) =>
      new Promise<void>((res) => {
        const n = nib.current;
        n.visible = true;
        n.drawing = false;
        gsap.to(n, { x, y, duration: dur / speed(), ease: "power2.inOut", onUpdate: renderNib, onComplete: () => res() });
      }),
    [renderNib],
  );

  const goHome = useCallback(() => {
    const n = nib.current;
    gsap.to(n, {
      x: home.x,
      y: home.y,
      duration: 0.6,
      ease: "power2.in",
      onUpdate: renderNib,
      onComplete: () => {
        n.visible = false;
        renderNib();
      },
    });
    if (presenceRef.current && presenceRef.current.mode === "drawing") presenceRef.current.mode = "speaking";
  }, [home.x, home.y, renderNib]);

  const next = useCallback(() => {
    const it = queue.current.shift();
    if (!it) {
      running.current = false;
      if (homeTimer.current) clearTimeout(homeTimer.current);
      homeTimer.current = setTimeout(() => {
        goHome();
        onIdleRef.current?.();
      }, 500);
      return;
    }
    running.current = true;
    if (homeTimer.current) clearTimeout(homeTimer.current);
    setItems((prev) => [...prev, it]);
  }, [goHome]);

  const done = useCallback(() => next(), [next]);

  useImperativeHandle(
    ref,
    () => ({
      run(actions) {
        for (const action of actions) queue.current.push({ key: ++keyRef.current, action, instant: false });
        if (!running.current) next();
      },
      place(actions) {
        setItems((prev) => [...prev, ...actions.map((action) => ({ key: ++keyRef.current, action, instant: true }))]);
      },
      clear(animated = true) {
        queue.current = [];
        running.current = false;
        gsap.killTweensOf(nib.current);
        const layer = inkLayer.current;
        if (!animated || !layer) {
          setItems([]);
          return Promise.resolve();
        }
        return new Promise<void>((res) => {
          gsap.to(layer, {
            opacity: 0,
            x: -24,
            duration: 0.55,
            ease: "power1.in",
            onComplete: () => {
              setItems([]);
              gsap.set(layer, { opacity: 1, x: 0 });
              res();
            },
          });
        });
      },
      pause() {
        gsap.globalTimeline.pause();
      },
      resume() {
        gsap.globalTimeline.resume();
      },
    }),
    [next],
  );

  // chalk dust shed by the nib
  useEffect(() => {
    const cv = dustCanvas.current!;
    const ctx = cv.getContext("2d")!;
    type Grain = { x: number; y: number; vx: number; vy: number; life: number; max: number; s: number; c: string };
    const grains: Grain[] = [];
    let raf = 0;
    let last = performance.now();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = Math.min(2, window.devicePixelRatio);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const sc = (w / W) * dpr;
      ctx.clearRect(0, 0, cv.width, cv.height);
      const n = nib.current;
      if (n.drawing && !reduced) {
        for (let i = 0; i < 3; i++) {
          grains.push({
            x: n.x + (Math.random() - 0.5) * 6,
            y: n.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 50,
            vy: -Math.random() * 30,
            life: 0,
            max: 0.5 + Math.random() * 0.9,
            s: 0.8 + Math.random() * 2.2,
            c: Math.random() < 0.8 ? "238,235,225" : "244,214,106",
          });
        }
      }
      for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i];
        g.life += dt;
        if (g.life > g.max) { grains.splice(i, 1); continue; }
        g.vy += 260 * dt;
        g.vx *= 0.96;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        const a = (1 - g.life / g.max) * 0.7;
        ctx.fillStyle = `rgba(${g.c},${a})`;
        ctx.beginPath();
        ctx.arc(g.x * sc, g.y * sc, g.s * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const ctx = { uid, flyTo, nib, renderNib, speed, presenceRef, done };

  return (
    <div className="board-frame">
      <div className="board-surface" style={height !== H ? { aspectRatio: `${W} / ${height}` } : undefined}>
        <svg viewBox={`0 0 ${W} ${height}`} className="absolute inset-0 h-full w-full" role="img" aria-label="Chalkboard">
          <defs>
            {grain && (
              <pattern id={`${uid}-grain`} patternUnits="userSpaceOnUse" width="256" height="256">
                <image href={grain} width="256" height="256" />
              </pattern>
            )}
            <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={height}>
              <rect width={W} height={height} fill={grain ? `url(#${uid}-grain)` : "#fff"} />
            </mask>
            <filter id={`${uid}-glow`} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="1.6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g ref={inkLayer}>
            {/* pictures sit under the chalk, so Sage can draw on top of them */}
            <g>
              {items.map((it) =>
                it.action.kind === "image" ? <ImageItem key={it.key} a={it.action} instant={it.instant} ctx={ctx} /> : null,
              )}
            </g>
            <g mask={`url(#${uid}-mask)`} filter={`url(#${uid}-glow)`}>
              {items.map((it) =>
                it.action.kind === "write" ? (
                  <WriteItem key={it.key} id={it.key} a={it.action} instant={it.instant} ctx={ctx} />
                ) : it.action.kind === "path" ? (
                  <PathItem key={it.key} id={it.key} a={it.action} instant={it.instant} ctx={ctx} />
                ) : null,
              )}
            </g>
          </g>
          <g ref={nibRef} style={{ opacity: 0, transition: "opacity .25s" }} pointerEvents="none">
            <circle r="16" fill="rgba(255,250,230,.18)" />
            <circle r="5" fill="#fffdf4" />
            <rect x="2" y="-44" width="11" height="44" rx="4" fill="#f3f0e6" transform="rotate(28)" opacity=".92" />
          </g>
        </svg>
        <canvas ref={dustCanvas} className="pointer-events-none absolute inset-0 h-full w-full" />
        {children}
      </div>
      <div className="chalk-tray">
        <span className="chalk-stick" style={{ left: "14%", width: 46, background: "#f1eee4" }} />
        <span className="chalk-stick" style={{ left: "19%", width: 30, background: "#f4d66a" }} />
        <span className="chalk-stick" style={{ left: "22.5%", width: 38, background: "#f4a3c0" }} />
        <span className="chalk-stick" style={{ left: "78%", width: 70, height: 12, top: -9, background: "linear-gradient(#3b3f45 60%, #c9c1a8 60%)", borderRadius: 3 }} />
      </div>
    </div>
  );
}

type Ctx = {
  uid: string;
  flyTo: (x: number, y: number, dur?: number) => Promise<void>;
  nib: React.RefObject<Nib>;
  renderNib: () => void;
  speed: () => number;
  presenceRef: React.RefObject<Presence | undefined>;
  done: () => void;
};

function WriteItem({ id, a, instant, ctx }: { id: number; a: Extract<BoardAction, { kind: "write" }>; instant: boolean; ctx: Ctx }) {
  const textRef = useRef<SVGTextElement>(null);
  const rectRef = useRef<SVGRectElement>(null);
  const size = a.size ?? 56;
  const title = a.font === "title";

  useLayoutEffect(() => {
    const t = textRef.current!, r = rectRef.current!;
    const b = t.getBBox();
    r.setAttribute("x", String(b.x - 8));
    r.setAttribute("y", String(b.y - 12));
    r.setAttribute("height", String(b.height + 24));
    if (instant) {
      r.setAttribute("width", String(b.width + 16));
      return;
    }
    r.setAttribute("width", "0");
    let cancelled = false;
    const st = { p: 0 };
    const chars = a.text.length;
    const dur = Math.min(2.6, Math.max(0.4, chars * 0.058 * Math.sqrt(size / 64) * (title ? 1.2 : 1)));
    const baseY = b.y + b.height * 0.62;
    (async () => {
      await ctx.flyTo(b.x, baseY);
      if (cancelled) return;
      if (ctx.presenceRef.current) ctx.presenceRef.current.mode = "drawing";
      const n = ctx.nib.current;
      n.drawing = true;
      gsap.to(st, {
        p: 1,
        duration: dur / ctx.speed(),
        ease: "none",
        onUpdate: () => {
          const w = b.width * st.p;
          r.setAttribute("width", String(w + 10));
          // the nib bobs up and down like a hand writing letters
          n.x = b.x + w;
          n.y = baseY + Math.sin(st.p * chars * 2.4) * b.height * 0.22 - b.height * 0.05;
          ctx.renderNib();
        },
        onComplete: () => {
          r.setAttribute("width", String(b.width + 16));
          n.drawing = false;
          ctx.done();
        },
      });
    })();
    return () => {
      cancelled = true;
      gsap.killTweensOf(st);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <g>
      <clipPath id={`${ctx.uid}-clip-${id}`}>
        <rect ref={rectRef} x="0" y="0" width="0" height="0" />
      </clipPath>
      <text
        ref={textRef}
        x={a.x}
        y={a.y}
        textAnchor={a.anchor ?? "start"}
        fill={INK[a.ink ?? "white"]}
        clipPath={`url(#${ctx.uid}-clip-${id})`}
        style={{
          fontFamily: title ? "var(--font-chalk), cursive" : "var(--font-hand), cursive",
          fontWeight: title ? 700 : 400,
          fontSize: size,
          letterSpacing: title ? 1 : 0.2,
        }}
      >
        {a.text}
      </text>
    </g>
  );
}

function PathItem({ id, a, instant, ctx }: { id: number; a: Extract<BoardAction, { kind: "path" }>; instant: boolean; ctx: Ctx }) {
  const width = a.width ?? 5;
  const [subs] = useState(() =>
    a.d
      .split(/(?=M)/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s, i) => roughen(s, width, a.rough ?? 1.1, id * 31 + i)),
  );
  const refs = useRef<(SVGPathElement | null)[]>([]);

  useLayoutEffect(() => {
    const els = refs.current.filter(Boolean) as SVGPathElement[];
    const lens = els.map((e) => e.getTotalLength());
    els.forEach((e, i) => {
      e.style.strokeDasharray = `${lens[i] + 2} ${lens[i] + 2}`;
      e.style.strokeDashoffset = instant ? "0" : String(lens[i] + 2);
    });
    if (instant) return;
    let cancelled = false;
    const tweens: object[] = [];
    (async () => {
      for (let i = 0; i < els.length; i++) {
        const e = els[i], L = lens[i];
        const p0 = e.getPointAtLength(0);
        await ctx.flyTo(p0.x, p0.y, i === 0 ? 0.28 : 0.14);
        if (cancelled) return;
        if (ctx.presenceRef.current) ctx.presenceRef.current.mode = "drawing";
        const n = ctx.nib.current;
        n.drawing = true;
        const st = { p: 0 };
        tweens.push(st);
        const dur = a.dur && els.length === 1 ? a.dur : Math.min(1.6, Math.max(0.22, L / 950));
        await new Promise<void>((res) =>
          gsap.to(st, {
            p: 1,
            duration: dur / ctx.speed(),
            ease: "power1.inOut",
            onUpdate: () => {
              e.style.strokeDashoffset = String((L + 2) * (1 - st.p));
              const pt = e.getPointAtLength(L * st.p);
              n.x = pt.x;
              n.y = pt.y;
              ctx.renderNib();
            },
            onComplete: () => res(),
          }),
        );
        n.drawing = false;
        if (cancelled) return;
      }
      ctx.done();
    })();
    return () => {
      cancelled = true;
      tweens.forEach((t) => gsap.killTweensOf(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <g opacity={a.opacity ?? 1}>
      {subs.map((d, i) => (
        <path
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          d={d}
          fill="none"
          stroke={INK[a.ink ?? "white"]}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

function ImageItem({ a, instant, ctx }: { a: Extract<BoardAction, { kind: "image" }>; instant: boolean; ctx: Ctx }) {
  const g = useRef<SVGGElement>(null);
  const tilt = a.tilt ?? -1.2;
  const cx = a.x + a.w / 2, cy = a.y + a.h / 2;

  useLayoutEffect(() => {
    const el = g.current!;
    if (instant) return;
    gsap.set(el, { opacity: 0 });
    let cancelled = false;
    let tw: gsap.core.Tween | null = null;
    (async () => {
      // Sage reaches up to the top corner and presses the picture onto the board
      await ctx.flyTo(a.x + 30, a.y + 10);
      if (cancelled) return;
      tw = gsap.fromTo(
        el,
        { opacity: 0, y: -18, scale: 1.04, transformOrigin: "50% 0%" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.7 / ctx.speed(),
          ease: "power2.out",
          onComplete: () => ctx.done(),
        },
      );
    })();
    return () => {
      cancelled = true;
      tw?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <g ref={g}>
      <g transform={`rotate(${tilt} ${cx} ${cy})`}>
        <rect x={a.x - 6} y={a.y + 10} width={a.w + 12} height={a.h + 6} fill="rgba(0,0,0,.35)" filter="blur(8px)" />
        <rect x={a.x - 4} y={a.y - 4} width={a.w + 8} height={a.h + 8} fill="#f4f1e8" />
        <image href={a.href} x={a.x} y={a.y} width={a.w} height={a.h} preserveAspectRatio="xMidYMid slice" />
        {/* two strips of tape */}
        <rect x={a.x - 26} y={a.y - 14} width={96} height={30} fill="rgba(240,232,200,.62)" transform={`rotate(-32 ${a.x + 22} ${a.y + 1})`} />
        <rect x={a.x + a.w - 70} y={a.y - 14} width={96} height={30} fill="rgba(240,232,200,.62)" transform={`rotate(30 ${a.x + a.w - 22} ${a.y + 1})`} />
      </g>
    </g>
  );
}
