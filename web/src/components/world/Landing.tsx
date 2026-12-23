"use client";

// The front of the board. Everything is chalk on the slate; Sage floats down the page beside you
// and turns into a drawing for each part of the story.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import TeacherOrb from "../TeacherOrb";
import { INK, roughen } from "../Board";
import Slate from "./Slate";
import { useSage } from "./useSage";
import { useMedia } from "./useMedia";
import type { Doodle } from "@/lesson/doodles";

const RESEARCH = "https://github.com/King-Eliah/studypilot/blob/main/docs/01-research.md";

const LEVEL_LINES = [
  { who: "Kid", ink: INK.yellow, line: "The sun warms the sea, and the water floats up as invisible steam." },
  { who: "Teen", ink: INK.blue, line: "The sun heats oceans and lakes, and water evaporates into vapour." },
  { who: "Adult", ink: INK.pink, line: "Solar energy evaporates surface water, and plants add more through transpiration." },
];

const STEPS = [
  { title: "Watch Sage teach", body: "She draws the idea on the board and talks you through it, in short chapters you can pause and replay." },
  { title: "Work it out with hints", body: "Stuck? She asks what you've tried and gives the smallest useful hint. You do the thinking." },
  { title: "Answer from memory", body: "Every lesson ends with questions you answer without looking. Pulling it out of memory is what makes it stick." },
  { title: "Come back at the right time", body: "She brings each idea back just before you'd forget it, planned backward from your exam date." },
];

const BARS: { label: string; rating: "high" | "moderate" | "low" }[] = [
  { label: "Testing yourself", rating: "high" },
  { label: "Spacing it out", rating: "high" },
  { label: "Explaining why", rating: "moderate" },
  { label: "Mixing problem types", rating: "moderate" },
  { label: "Highlighting", rating: "low" },
  { label: "Rereading", rating: "low" },
];

const HERO_SHAPES: (Doodle | null)[] = [null, "bulb", null, "heart", null, "drop", null, "pie"];

export default function Landing() {
  const { presence, spot } = useSage();
  const heroOn = useRef(true);
  const wide = useMedia("(min-width: 1024px)");
  // on a phone, Sage is the hero; once you scroll past it she tucks into the corner and keeps changing
  const [docked, setDocked] = useState(false);

  // in the hero, Sage shows off: she turns into a few drawings and back
  useEffect(() => {
    let k = 0;
    const id = setInterval(() => {
      if (!heroOn.current) return;
      k = (k + 1) % HERO_SHAPES.length;
      presence.shape = HERO_SHAPES[k];
    }, 1900);
    return () => clearInterval(id);
  }, [presence]);

  // further down, she becomes whatever the section at mid-screen is about
  useEffect(() => {
    let raf = 0;
    let current = "";
    const pick = () => {
      raf = 0;
      const els = document.querySelectorAll<HTMLElement>("[data-shape]");
      let shape = "hero";
      for (const el of els) if (el.getBoundingClientRect().top < innerHeight * 0.5) shape = el.dataset.shape ?? shape;
      // the sign-off at the bottom has the screen to itself: she steps aside as soon as it comes up
      const last = els[els.length - 1];
      setDocked(shape !== "hero" && !!last && last.getBoundingClientRect().top > innerHeight * 0.97);
      if (shape === current) return;
      current = shape;
      heroOn.current = shape === "hero";
      presence.shape = shape === "hero" ? null : (shape as Doodle);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(pick); };
    pick();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, [presence]);

  return (
    <Slate profile={null}>
      <div className="mx-auto grid max-w-[1320px] gap-x-12 lg:grid-cols-[1fr_minmax(260px,360px)]">
        <div className="min-w-0">
          {/* hero */}
          <section id="hero" data-shape="hero" className="relative pt-[clamp(32px,9vh,110px)]">
            {wide === false && (
              <div className="relative mx-auto -mt-4 mb-1 aspect-square w-[min(68vw,340px)]" aria-hidden>
                <div className={docked ? "sage-dock" : "absolute inset-0"}>
                  <TeacherOrb presence={presence} className="h-full w-full" />
                </div>
              </div>
            )}
            <h1 className="font-chalk text-[clamp(3.6rem,16vw,9rem)] font-bold leading-[.9] lg:text-[clamp(3.4rem,10vw,9rem)]">
              <span className="write-on block" style={{ ["--d" as string]: ".3s", ["--dur" as string]: "1s" }}>Learn how</span>
              <span className="write-on block" style={{ ["--d" as string]: "1.1s", ["--dur" as string]: "1s" }}>to learn.</span>
            </h1>
            <svg viewBox="0 0 600 20" className="mt-3 h-4 w-[min(600px,82%)] overflow-visible" aria-hidden>
              <path d="M 4 12 C 150 4, 330 18, 596 8" pathLength={1} className="chalk-draw" fill="none" stroke={INK.yellow} strokeWidth="6" strokeLinecap="round" style={{ ["--d" as string]: "2s" }} />
            </svg>
            <p className="write-on mt-6 font-hand text-[clamp(1.4rem,2.6vw,2.2rem)] text-chalk-blue" style={{ ["--d" as string]: "2.2s", ["--dur" as string]: "1.2s" }}>
              A teacher who draws, talks, and makes you think.
            </p>
            <div className="flex flex-col">
              <p className="fade-in order-2 mt-8 max-w-[52ch] text-[1.1rem] leading-relaxed text-chalk/80 lg:order-1 lg:mt-6" style={{ ["--d" as string]: "3s" }}>
                Sage explains things the way a good teacher does: out loud, at a chalkboard, at your level. Pick a class, ask about
                anything, or hand over your lecture slides. Your first lesson is how to study, from the research.
              </p>
              <div className="fade-in order-1 mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 lg:order-2 lg:mt-9" style={{ ["--d" as string]: "3.2s" }}>
                <Link href="/app" className="btn-chalk text-lg">Come in</Link>
                <a href="#how" className="font-hand text-[1.3rem] text-chalk-dim underline decoration-dashed underline-offset-4 hover:text-chalk">How a lesson works</a>
              </div>
            </div>
          </section>

          {/* the problem */}
          <section data-shape="magnifier" className="mt-28 lg:mt-[22vh]">
            <h2 className="font-chalk text-[clamp(2.4rem,5vw,4.2rem)] font-bold leading-[1]">Most students study the hard way.</h2>
            <p className="mt-5 max-w-[56ch] text-[1.1rem] leading-relaxed text-chalk/80">
              In 2013, five psychologists reviewed hundreds of studies on ten popular study methods. Only two earned their top
              rating: testing yourself, and spacing study out over days. The two most students rely on, rereading and
              highlighting, came last. Rereading feels like learning because the page looks familiar. A week later, most of it is gone.
            </p>
            <ChalkBars />
            <p className="mt-3 text-sm text-chalk-dim">Dunlosky, Rawson, Marsh, Nathan &amp; Willingham (2013), <i>Psychological Science in the Public Interest</i>.</p>
          </section>

          {/* the guardrail */}
          <section data-shape="question" className="mt-28 lg:mt-[22vh]">
            <h2 className="font-chalk text-[clamp(2.4rem,5vw,4.2rem)] font-bold leading-[1]">A tutor that won&apos;t do your homework.</h2>
            <p className="mt-5 max-w-[56ch] text-[1.1rem] leading-relaxed text-chalk/80">
              In a 2025 study of about 1,000 high school maths students, those given a plain AI chatbot scored higher in practice,
              then lower on the exam, because the chatbot did the thinking for them. A tutor version that gave hints instead of
              answers caused no such drop. So Sage is built like the tutor.
            </p>
            <div className="mt-10 grid gap-10 sm:grid-cols-2">
              <div>
                <p className="font-chalk text-[clamp(4rem,9vw,7rem)] font-bold leading-none text-chalk-pink">−17%</p>
                <p className="mt-2 font-hand text-[1.4rem]">on the exam, with a plain chatbot</p>
              </div>
              <div>
                <p className="font-chalk text-[clamp(4rem,9vw,7rem)] font-bold leading-none text-chalk-yellow">no drop</p>
                <p className="mt-2 font-hand text-[1.4rem]">with a tutor that gives hints</p>
              </div>
            </div>
            <ul className="mt-10 grid max-w-[60ch] gap-3 font-hand text-[1.35rem]">
              {["She asks what you've tried before she helps", "She gives the smallest hint that gets you moving", "She has you explain the step in your own words", "She checks you remember it days later, not just today"].map((t) => (
                <li key={t} className="flex items-start gap-3">
                  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden className="mt-1 shrink-0"><path d="M 4 14 L 10 20 L 22 5" fill="none" stroke={INK.yellow} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-chalk-dim">Bastani et al. (2025), <i>PNAS</i> 122(26). <a href={RESEARCH} className="underline underline-offset-4 hover:text-chalk">All our sources</a></p>
          </section>

          {/* anyone */}
          <section data-shape="drop" className="mt-28 lg:mt-[22vh]">
            <h2 className="font-chalk text-[clamp(2.4rem,5vw,4.2rem)] font-bold leading-[1]">The same idea, for a kid or a grown-up.</h2>
            <p className="mt-5 max-w-[56ch] text-[1.1rem] leading-relaxed text-chalk/80">
              Tell Sage who&apos;s learning and the lesson changes: the words, the examples, how fast she talks and how much goes on
              the board. Here&apos;s evaporation, three ways.
            </p>
            <dl className="mt-10 grid gap-8">
              {LEVEL_LINES.map((l) => (
                <div key={l.who} className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-6">
                  <dt className="font-chalk text-[2rem] font-bold leading-tight" style={{ color: l.ink }}>{l.who}</dt>
                  <dd className="font-hand text-[clamp(1.3rem,2.2vw,1.8rem)] leading-snug">&ldquo;{l.line}&rdquo;</dd>
                </div>
              ))}
            </dl>
            <p className="mt-10 max-w-[56ch] text-[1.1rem] leading-relaxed text-chalk/80">
              Got slides from class? Drop in a PDF or PowerPoint. Sage reads every page, pins the important ones to the board,
              teaches them to you, then checks what you remember.
            </p>
          </section>

          {/* how a lesson works */}
          <section id="how" data-shape="star" className="mt-28 lg:mt-[22vh]">
            <h2 className="font-chalk text-[clamp(2.4rem,5vw,4.2rem)] font-bold leading-[1]">How a lesson works</h2>
            <ol className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2">
              {STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[3.2rem_1fr] gap-2">
                  <span className="font-chalk text-[3.2rem] font-bold leading-none text-chalk-blue">{i + 1}</span>
                  <div>
                    <h3 className="font-chalk text-[1.7rem] font-bold leading-tight">{s.title}</h3>
                    <p className="mt-2 text-chalk/80">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* close */}
          <section data-shape="bulb" className="mt-28 pb-28 lg:mt-[24vh] lg:pb-[10vh]">
            <p className="font-hand text-[clamp(1.4rem,2.4vw,2rem)] text-chalk-blue">Ready when you are.</p>
            <h2 className="mt-1 font-chalk text-[clamp(3rem,8vw,6.6rem)] font-bold leading-[.92]">Pull up a chair.</h2>
            <Link href="/app" className="btn-chalk mt-9 text-lg">Come in</Link>
            <p className="mt-16 text-sm text-chalk-dim">Built for Cosmo Hacks 2027 by team COSMOcare.</p>
          </section>
        </div>

        {/* Sage follows you down the page */}
        <aside className="hidden lg:block" aria-hidden>
          {wide && <div ref={spot} className="sticky top-[12vh] mt-16 aspect-square w-full">
            <TeacherOrb presence={presence} className="h-full w-full" />
          </div>}
        </aside>
      </div>
    </Slate>
  );
}

/** Dunlosky et al. (2013) utility ratings, drawn in chalk when they scroll into view. */
function ChalkBars() {
  const box = useRef<HTMLDivElement>(null);
  const narrow = useMedia("(max-width: 639px)");
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { threshold: 0.4 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  // wide: label, then the bar beside it. narrow: label above its bar, so the words stay big on a phone
  const bars = useMemo(
    () =>
      BARS.map((b, i) => {
        const len = narrow
          ? (b.rating === "high" ? 270 : b.rating === "moderate" ? 170 : 60)
          : (b.rating === "high" ? 470 : b.rating === "moderate" ? 290 : 100);
        const y = narrow ? 30 + i * 96 : 40 + i * 78;
        const bx = narrow ? 14 : 360, by = narrow ? y + 46 : y;
        return { ...b, y, by, len, bx, d: roughen(`M ${bx} ${by} L ${bx + len} ${by + 2}`, 30, 0.6, i * 11 + 4) };
      }),
    [narrow],
  );
  const ink = (r: string) => (r === "high" ? INK.yellow : r === "moderate" ? INK.white : INK.pink);
  return (
    <div ref={box} className="mt-10 max-w-[900px]">
      <svg viewBox={narrow ? "0 0 420 590" : "0 0 960 500"} className="w-full" role="img" aria-label="Study methods rated: testing yourself and spacing it out high; explaining why and mixing problem types moderate; highlighting and rereading low.">
        {bars.map((b, i) => (
          <g key={b.label}>
            <text x="0" y={b.y + 12} fill={INK.white} style={{ fontFamily: "var(--font-hand)", fontSize: narrow ? 30 : 34 }}>{b.label}</text>
            {on && (
              <path d={b.d} pathLength={1} className="chalk-draw" fill="none" stroke={ink(b.rating)} strokeWidth={narrow ? 24 : 30} strokeLinecap="round" opacity=".85" style={{ ["--d" as string]: `${i * 0.18}s`, ["--dur" as string]: ".7s" }} />
            )}
            {on && (
              <text x={b.bx + b.len + (narrow ? 26 : 44)} y={b.by + 10} fill={INK.blue} className="fade-in" style={{ fontFamily: "var(--font-hand)", fontSize: 28, ["--d" as string]: `${i * 0.18 + 0.6}s` }}>{b.rating}</text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
