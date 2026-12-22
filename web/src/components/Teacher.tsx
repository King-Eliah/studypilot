"use client";

// Sage, drawn as a person. She stands in front of the board, holds the chalk, and everything she
// does is read from the shared `presence`: her mouth moves with the voice level, her eyes and head
// follow the chalk nib, her arm reaches toward it while it draws, and she tilts her head while she
// waits for an answer. One rAF loop writes attributes directly, so React never re-renders per frame.

import { useEffect, useId, useRef } from "react";
import type { Presence } from "./TeacherOrb";

const C = {
  skin: "#8a5a3c",
  skinShade: "#6f442c",
  skinLight: "#a06b49",
  hair: "#20150f",
  hairLight: "#3a281e",
  cardigan: "#d39b38",
  cardiganShade: "#a87422",
  blouse: "#f3eee3",
  blouseShade: "#d9d1c1",
  band: "#f4a3c0",
  glasses: "#1c130e",
  lip: "#4a1c17",
  mouth: "#3a1512",
  chalk: "#f6f3ea",
};

const SHOULDER = { x: 104, y: 276 };
const UPPER = 84;
const FORE = 78;

type Props = {
  presence: Presence;
  className?: string;
  style?: React.CSSProperties;
  /** Wave hello (used on the intro, before the lesson starts). */
  greet?: boolean;
};

export default function Teacher({ presence, className = "", style, greet = false }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const root = useRef<SVGGElement>(null);
  const head = useRef<SVGGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const pupils = useRef<SVGGElement>(null);
  const brows = useRef<SVGGElement>(null);
  const mouth = useRef<SVGPathElement>(null);
  const upper = useRef<SVGGElement>(null);
  const fore = useRef<SVGGElement>(null);
  const chalk = useRef<SVGRectElement>(null);
  const greetRef = useRef(greet);
  greetRef.current = greet;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = { speak: 0, lookX: 0, lookY: 0, reach: 0, tilt: 0, excite: 0, wave: 0, a1: 100, a2: -118 };
    let blinkAt = performance.now() + 1800;
    let blinkT = -1;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      presence.speak = Math.max(0, presence.speak - dt * 2.2);
      const ease = (k: number) => Math.min(1, dt * k);
      s.speak += (presence.speak - s.speak) * ease(10);
      s.lookX += (presence.look.x - s.lookX) * ease(4);
      s.lookY += (presence.look.y - s.lookY) * ease(4);
      s.reach += ((presence.reach ?? 0) - s.reach) * ease(4);
      s.tilt += ((presence.mode === "listening" ? 1 : 0) - s.tilt) * ease(3);
      s.excite += ((presence.mode === "idle" ? 0 : 1) - s.excite) * ease(2);
      s.wave += ((greetRef.current ? 1 : 0) - s.wave) * ease(3);

      // the whole figure: breathing, a little lean toward the chalk
      const breath = reduced ? 0 : Math.sin(t * 1.4) * 1.6;
      const bob = reduced ? 0 : Math.sin(t * 8) * s.speak * 1.4;
      root.current?.setAttribute(
        "transform",
        `translate(0 ${(breath - bob).toFixed(2)}) rotate(${(s.lookX * 3 * s.reach).toFixed(2)} 160 440)`,
      );

      // head turns toward where she's looking, tilts when she asks a question
      const headRot = s.lookX * 5 + s.lookY * 2 - s.tilt * 8 + (reduced ? 0 : Math.sin(t * 0.7) * 1.2);
      head.current?.setAttribute("transform", `translate(${(s.lookX * 4).toFixed(2)} ${(s.lookY * 2).toFixed(2)}) rotate(${headRot.toFixed(2)} 160 214)`);
      pupils.current?.setAttribute("transform", `translate(${(s.lookX * 3.2).toFixed(2)} ${(s.lookY * 2.4).toFixed(2)})`);

      // blink
      if (now > blinkAt && blinkT < 0) blinkT = 0;
      let sy = 1;
      if (blinkT >= 0) {
        blinkT += dt;
        sy = Math.max(0.08, Math.abs(Math.cos(Math.min(1, blinkT / 0.15) * Math.PI)));
        if (blinkT > 0.15) { blinkT = -1; blinkAt = now + 2400 + Math.random() * 3600; sy = 1; }
      }
      eyes.current?.setAttribute("transform", `translate(0 152) scale(1 ${sy.toFixed(3)}) translate(0 -152)`);
      brows.current?.setAttribute("transform", `translate(0 ${(-s.excite * 2 - s.speak * 3 - s.tilt * 2).toFixed(2)})`);

      // mouth: a smile that opens with the voice
      const open = reduced ? Math.min(0.4, s.speak) : Math.min(1, s.speak * 1.6) * (0.7 + 0.3 * Math.sin(t * 21));
      const smile = 5 + s.excite * 1.5 - s.tilt * 1.5;
      const w = 16 - open * 3;
      mouth.current?.setAttribute(
        "d",
        `M ${160 - w} 191 Q 160 ${(191 + smile - open * 2).toFixed(1)} ${160 + w} 191 Q 160 ${(191 + smile + open * 19).toFixed(1)} ${160 - w} 191 Z`,
      );

      // the chalk arm: two joints. Rest: chalk held at the chest. Reach: toward the nib.
      // Greeting: arm up, hand waving.
      let a1 = 102, a2 = -122;
      if (s.reach > 0.01) {
        const target = (Math.atan2(Math.min(0.2, s.lookY) - 0.35, Math.min(-0.25, s.lookX)) * 180) / Math.PI; // left and up
        const ra1 = (target < 0 ? target + 360 : target) + 14;
        const scribble = reduced ? 0 : Math.sin(t * 15) * 5;
        a1 = a1 + (ra1 - a1) * s.reach;
        a2 = a2 + (-28 + scribble - a2) * s.reach;
      }
      if (s.wave > 0.01) {
        const wa = reduced ? 0 : Math.sin(t * 7) * 14;
        a1 = a1 + (198 - a1) * s.wave;
        a2 = a2 + (74 + wa - a2) * s.wave;
      }
      s.a1 += (a1 - s.a1) * ease(7);
      s.a2 += (a2 - s.a2) * ease(9);
      upper.current?.setAttribute("transform", `translate(${SHOULDER.x} ${SHOULDER.y}) rotate(${s.a1.toFixed(2)})`);
      // the chalk leaves her hand while the nib is out on the board
      chalk.current?.setAttribute("opacity", (1 - s.reach).toFixed(2));
      fore.current?.setAttribute("transform", `translate(${UPPER} 0) rotate(${s.a2.toFixed(2)})`);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [presence]);

  return (
    <svg
      viewBox="0 0 320 440"
      className={`overflow-visible ${className}`}
      aria-hidden="true"
      style={{ filter: "drop-shadow(0 18px 22px rgba(0,0,0,.45))", ...style }}
    >
      <defs>
        <linearGradient id={`t-fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.78" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`t-mask-${uid}`} maskUnits="userSpaceOnUse" x="-200" y="-40" width="720" height="480">
          <rect x="-200" y="-40" width="720" height="480" fill={`url(#t-fade-${uid})`} />
        </mask>
        <radialGradient id={`t-face-${uid}`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor={C.skinLight} />
          <stop offset="0.7" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinShade} />
        </radialGradient>
      </defs>

      <g mask={`url(#t-mask-${uid})`}>
        <g ref={root}>
          {/* hair behind the head */}
          <g transform="translate(0 20)">
            <circle cx="160" cy="62" r="36" fill={C.hair} />
            <circle cx="146" cy="52" r="10" fill={C.hairLight} opacity=".5" />
          </g>

          {/* the far arm, hanging down */}
          <path d="M 222 262 C 252 280, 260 340, 258 440 L 226 440 C 228 360, 222 310, 212 280 Z" fill={C.cardiganShade} />

          {/* body */}
          <path d="M 64 440 C 62 340, 74 276, 118 258 L 160 250 L 202 258 C 246 276, 258 340, 256 440 Z" fill={C.cardigan} />
          <path d="M 64 440 C 62 360, 70 300, 92 276 C 84 320, 86 380, 92 440 Z" fill={C.cardiganShade} opacity=".55" />
          {/* blouse and collar */}
          <path d="M 132 256 L 160 318 L 188 256 Z" fill={C.blouse} />
          <path d="M 132 256 L 147 248 L 160 270 L 150 286 Z M 188 256 L 173 248 L 160 270 L 170 286 Z" fill={C.blouse} stroke={C.blouseShade} strokeWidth="1.5" strokeLinejoin="round" />
          {/* cardigan edges and buttons */}
          <path d="M 132 258 L 160 322 L 160 440" fill="none" stroke={C.cardiganShade} strokeWidth="2.5" />
          <path d="M 188 258 L 160 322" fill="none" stroke={C.cardiganShade} strokeWidth="2.5" />
          {[350, 384, 418].map((y) => <circle key={y} cx="168" cy={y} r="4" fill={C.cardiganShade} />)}
          {/* name badge */}
          <rect x="190" y="312" width="40" height="18" rx="3" fill={C.blouse} transform="rotate(-6 210 321)" />
          <text x="210" y="325" fontSize="11" textAnchor="middle" fill={C.cardiganShade} fontFamily="var(--font-hand)" fontWeight="700" transform="rotate(-6 210 321)">Sage</text>

          {/* neck */}
          <path d="M 144 196 L 176 196 L 178 252 Q 160 262 142 252 Z" fill={C.skinShade} />
          <path d="M 144 236 Q 160 248 176 236 L 177 250 Q 160 260 143 250 Z" fill="#5d3824" opacity=".5" />

          <g transform="translate(0 20)">
          <g ref={head}>
            {/* ears and earrings */}
            <ellipse cx="110" cy="158" rx="9" ry="13" fill={C.skinShade} />
            <ellipse cx="210" cy="158" rx="9" ry="13" fill={C.skinShade} />
            <circle cx="110" cy="176" r="5" fill="none" stroke="#e9c46a" strokeWidth="2" />
            <circle cx="210" cy="176" r="5" fill="none" stroke="#e9c46a" strokeWidth="2" />
            {/* face */}
            <path d="M 112 140 C 112 96, 136 84, 160 84 C 184 84, 208 96, 208 140 C 208 178, 190 208, 160 210 C 130 208, 112 178, 112 140 Z" fill={`url(#t-face-${uid})`} />
            {/* hair cap and headband */}
            <path d="M 108 152 C 98 96, 126 74, 160 74 C 194 74, 222 96, 212 152 C 208 124, 196 110, 178 104 C 160 112, 138 110, 124 104 C 114 116, 110 132, 108 152 Z" fill={C.hair} />
            <path d="M 117 104 C 134 88, 186 88, 203 104" fill="none" stroke={C.band} strokeWidth="7" strokeLinecap="round" />
            {/* cheeks */}
            <ellipse cx="132" cy="176" rx="10" ry="6" fill="#b4573c" opacity=".28" />
            <ellipse cx="188" cy="176" rx="10" ry="6" fill="#b4573c" opacity=".28" />
            {/* brows */}
            <g ref={brows}>
              <path d="M 126 130 Q 139 123 151 129" fill="none" stroke={C.hair} strokeWidth="4" strokeLinecap="round" />
              <path d="M 169 129 Q 181 123 194 130" fill="none" stroke={C.hair} strokeWidth="4" strokeLinecap="round" />
            </g>
            {/* eyes */}
            <g ref={eyes}>
              <ellipse cx="139" cy="152" rx="7" ry="7.5" fill="#fbf8f1" />
              <ellipse cx="181" cy="152" rx="7" ry="7.5" fill="#fbf8f1" />
              <g ref={pupils}>
                <circle cx="139" cy="152.5" r="4.6" fill="#1a110c" />
                <circle cx="181" cy="152.5" r="4.6" fill="#1a110c" />
                <circle cx="140.6" cy="150.6" r="1.5" fill="#fff" />
                <circle cx="182.6" cy="150.6" r="1.5" fill="#fff" />
              </g>
            </g>
            {/* glasses */}
            <g fill="none" stroke={C.glasses} strokeWidth="3">
              <rect x="122" y="138" width="34" height="28" rx="12" />
              <rect x="164" y="138" width="34" height="28" rx="12" />
              <path d="M 156 150 Q 160 146 164 150" />
              <path d="M 122 148 L 113 145 M 198 148 L 207 145" />
            </g>
            <path d="M 127 142 L 133 140" stroke="#fff" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
            {/* nose and mouth */}
            <path d="M 158 158 Q 153 172 158 176 Q 162 178 165 175" fill="none" stroke={C.skinShade} strokeWidth="2.5" strokeLinecap="round" />
            <path ref={mouth} d="M 145 191 Q 160 196 175 191 Q 160 196 145 191 Z" fill={C.mouth} stroke={C.lip} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          </g>
          </g>

          {/* the chalk arm */}
          <g ref={upper} transform={`translate(${SHOULDER.x} ${SHOULDER.y}) rotate(102)`}>
            <rect x="-14" y="-17" width={UPPER + 22} height="34" rx="17" fill={C.cardigan} />
            <path d={`M 0 10 L ${UPPER} 10`} stroke={C.cardiganShade} strokeWidth="3" strokeLinecap="round" opacity=".6" />
            <g ref={fore} transform={`translate(${UPPER} 0) rotate(-122)`}>
              <rect x="-14" y="-15" width={FORE + 10} height="30" rx="15" fill={C.cardigan} />
              <rect x={FORE - 14} y="-15" width="12" height="30" rx="5" fill={C.cardiganShade} />
              {/* hand with chalk */}
              <g transform={`translate(${FORE + 10} 0)`}>
                <rect ref={chalk} x="4" y="-4" width="26" height="8" rx="3" fill={C.chalk} transform="rotate(-18)" />
                <ellipse cx="2" cy="0" rx="14" ry="12" fill={C.skin} />
                <path d="M -2 -8 Q 10 -10 12 -2" fill="none" stroke={C.skinShade} strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
