"use client";

// The board you arrive at. Sage writes hello, offers to pick up where you stopped, and your classes
// are drawn across the slate in chalk. Point at one and Sage turns into its drawing; click it and
// the board zooms in.

import { useEffect, useRef, useState } from "react";
import TeacherOrb from "../TeacherOrb";
import Slate, { LevelWords } from "./Slate";
import ChalkArt, { chalkArtCss } from "./ChalkArt";
import ChalkCircle, { Tally } from "./ChalkCircle";
import ZoomLink from "./ZoomLink";
import SlidesPaper from "./SlidesPaper";
import JobOverlay from "./JobOverlay";
import { useProfile } from "./useProfile";
import { useLessonWriter } from "./useLessonWriter";
import { useSage } from "./useSage";
import { BUILT_IN, createClass, listClasses, readLast, readResult, type ClassInfo, type LastLesson, type Result } from "@/lesson/classes";
import type { ParsedDeck } from "@/lesson/slides";
import type { Level } from "@/lesson/types";
import type { Profile } from "@/lesson/store";

export const SUGGEST: Record<Level, string[]> = {
  child: ["Why is the sky blue?", "How do bees make honey?", "What are dinosaurs?", "How do plants drink?"],
  teen: ["How vaccines work", "Photosynthesis", "Newton's laws of motion", "Why the Roman Empire fell"],
  adult: ["How inflation works", "The basics of machine learning", "How mortgages work", "What causes the seasons"],
};

export default function Home() {
  const { profile, setProfile, loaded } = useProfile();
  const { presence, spot } = useSage();
  const [classes, setClasses] = useState<ClassInfo[]>(BUILT_IN);
  const [last, setLast] = useState<LastLesson | null>(null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [deck, setDeck] = useState<ParsedDeck | null>(null);
  const [topic, setTopic] = useState("");
  const writer = useLessonWriter(profile ?? { name: "", level: "teen" });
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLast(readLast());
    listClasses().then((cs) => {
      setClasses(cs);
      const r: Record<string, Result> = {};
      for (const c of cs) for (const l of c.lessons) { const v = readResult(l.id); if (v) r[l.id] = v; }
      setResults(r);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    presence.shape = writer.job?.step === "writing" ? "bulb" : null;
  }, [writer.job, presence]);

  const sage = (
    <div ref={spot} className="aspect-square w-full">
      <TeacherOrb presence={presence} className="h-full w-full" />
    </div>
  );

  if (!loaded) return <Slate profile={null}>{null}</Slate>;
  if (!profile?.name) return <Slate profile={null}><Welcome onDone={setProfile} sage={sage} presence={presence} /></Slate>;

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const classOf = (id: string) => classes.find((c) => c.lessons.some((l) => l.id === id));
  const lastClass = last ? classOf(last.id) : undefined;
  const lastLesson = lastClass?.lessons.find((l) => l.id === last?.id);
  const unfinished = !!(last && lastLesson && !(results[last.id] && (results[last.id].at ?? 0) >= last.at));
  const scored = classes.flatMap((c) => c.lessons.filter((l) => results[l.id]).map((l) => ({ l, r: results[l.id] })));
  scored.sort((a, b) => (b.r.at ?? 0) - (a.r.at ?? 0));

  const ask = (t: string) => {
    if (!t.trim()) return;
    writer.write({ topic: t.trim(), classId: async () => (await createClass(t.trim())).id });
  };
  const teachSlides = (focus: string, into: string) => {
    if (!deck) return;
    const name = deck.file.replace(/\.[^.]+$/, "");
    writer.write({ deck, topic: focus || undefined, classId: into === "new" ? async () => (await createClass(name)).id : into });
  };

  return (
    <Slate profile={profile} onProfile={setProfile}>
      <style>{chalkArtCss}</style>
      <div className="mx-auto grid max-w-[1320px] gap-x-12 lg:grid-cols-[1fr_minmax(240px,320px)]">
        <div className="min-w-0">
          {/* hello, and the question */}
          <section className="relative pt-[clamp(28px,7vh,80px)]">
            <div className="float-right -mr-2 -mt-4 ml-2 w-[30vw] max-w-[170px] lg:hidden">{sage}</div>
            <p className="write-on font-hand text-[clamp(1.4rem,2.4vw,2rem)] text-chalk-blue" style={{ ["--d" as string]: ".15s" }}>{hello}, {profile.name}.</p>
            <h1 className="write-on mt-1 max-w-[14ch] font-chalk text-[clamp(3rem,8.4vw,7.2rem)] font-bold leading-[.92] text-chalk" style={{ ["--d" as string]: ".55s", ["--dur" as string]: "1.3s" }}>
              What shall we learn?
            </h1>
            <svg viewBox="0 0 600 20" className="mt-3 h-4 w-[min(560px,80%)] overflow-visible" aria-hidden>
              <path d="M 4 12 C 150 4, 330 18, 596 8" pathLength={1} className="chalk-draw" fill="none" stroke="#f4d66a" strokeWidth="6" strokeLinecap="round" style={{ ["--d" as string]: "1.7s" }} />
            </svg>

            <form className="fade-in mt-10 max-w-[760px]" style={{ ["--d" as string]: "1.9s" }} onSubmit={(e) => { e.preventDefault(); ask(topic); }}>
              <label htmlFor="ask" className="sr-only">What should Sage teach you?</label>
              <div className="flex items-end gap-4">
                <input
                  id="ask"
                  ref={input}
                  className="chalk-input min-w-0 flex-1"
                  value={topic}
                  onChange={(e) => { setTopic(e.target.value); presence.mode = e.target.value ? "listening" : "idle"; }}
                  onBlur={() => (presence.mode = "idle")}
                  placeholder="Teach me about…"
                  maxLength={300}
                />
                <button type="submit" disabled={!topic.trim()} className="btn-chalk shrink-0 disabled:opacity-40">Teach me</button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2">
                <span className="mr-1 font-hand text-[1.15rem] text-chalk-dim">or try</span>
                {SUGGEST[profile.level].map((s) => (
                  <button key={s} type="button" onClick={() => { setTopic(s); input.current?.focus(); }} className="chalk-chip">{s}</button>
                ))}
              </div>
            </form>

            {/* pick up where we stopped */}
            <div className="fade-in mt-10 flex items-start gap-3" style={{ ["--d" as string]: "2.2s" }}>
              <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden className="mt-1 shrink-0">
                <path d="M 4 4 C 6 20, 14 30, 36 30 M 28 22 L 37 30 L 28 37" fill="none" stroke="#94d3f2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {unfinished && lastLesson && last ? (
                <p className="font-hand text-[clamp(1.2rem,1.8vw,1.5rem)] leading-snug text-chalk">
                  We stopped at chapter {Math.min(last.of, last.scene + 1)} of {lastLesson.title}.{" "}
                  <ZoomLink href={lastLesson.href} className="relative inline-block px-2 font-bold text-chalk-yellow" onHover={(on) => (presence.shape = on ? lastLesson.art : null)}>
                    Carry on
                  </ZoomLink>
                </p>
              ) : (
                <p className="font-hand text-[clamp(1.2rem,1.8vw,1.5rem)] leading-snug text-chalk">
                  {results["how-to-study"] ? "Or open one of your classes below." : "New here? Start with "}
                  {!results["how-to-study"] && (
                    <ZoomLink href="/lesson/how-to-study" className="relative inline-block px-1 font-bold text-chalk-yellow" onHover={(on) => (presence.shape = on ? "bulb" : null)}>
                      how to actually study
                    </ZoomLink>
                  )}
                  {!results["how-to-study"] && ". It makes every other class easier."}
                </p>
              )}
            </div>
          </section>

          {/* your classes, drawn on the board */}
          <section aria-labelledby="classes" className="mt-20">
            <h2 id="classes" className="font-hand text-[1.7rem] text-chalk-dim">Your classes</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 xl:grid-cols-4">
              {classes.map((c, i) => (
                <ClassDrawing key={c.id} c={c} i={i} done={c.lessons.filter((l) => results[l.id]).length} onHover={(on) => (presence.shape = on ? c.art : null)} />
              ))}
              <li className="fade-in" style={{ ["--d" as string]: `${2.4 + classes.length * 0.12}s` }}>
                <button onClick={() => input.current?.focus()} className="group relative flex w-full flex-col items-center px-2 py-3 text-center">
                  <svg viewBox="0 0 100 100" className="h-28 w-28" aria-hidden>
                    <path d="M 50 18 L 50 82 M 18 50 L 82 50" fill="none" stroke="rgba(238,235,225,.55)" strokeWidth="6" strokeLinecap="round" className="transition-[stroke] group-hover:stroke-[#f4d66a]" />
                  </svg>
                  <span className="mt-1 font-chalk text-[1.5rem] font-bold leading-tight text-chalk/80 group-hover:text-chalk">Start a class</span>
                  <span className="font-hand text-chalk-dim">on anything you like</span>
                </button>
              </li>
            </ul>
          </section>

          {/* slides on paper, and how you're doing in tallies */}
          <div className="mt-20 grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
            <section aria-labelledby="slides">
              <SlidesPaper
                deck={deck}
                classes={classes.map((c) => ({ id: c.id, name: c.name }))}
                onFiles={async (f) => { const d = await writer.readFile(f); if (d) setDeck(d); }}
                onClear={() => setDeck(null)}
                onTeach={teachSlides}
              />
            </section>
            <section aria-labelledby="progress">
              <h2 id="progress" className="font-hand text-[1.7rem] text-chalk-dim">How you&apos;re doing</h2>
              {scored.length === 0 ? (
                <p className="mt-2 max-w-[30ch] font-hand text-[1.2rem] leading-snug text-chalk/75">Every lesson ends with a few questions you answer from memory. I&apos;ll keep score here.</p>
              ) : (
                <ul className="mt-3 grid gap-3">
                  {scored.slice(0, 6).map(({ l, r }) => (
                    <li key={l.id} className="flex items-center justify-between gap-3 font-hand text-[1.2rem]">
                      <span className="min-w-0 truncate">{l.title}</span>
                      <Tally score={r.score} of={r.of} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        {/* Sage, floating beside you as you scroll */}
        <aside className="hidden lg:block" aria-hidden>
          <div className="sticky top-[8vh] mt-8">{sage}</div>
        </aside>
      </div>

      {writer.job && <JobOverlay job={writer.job} onClose={() => writer.setJob(null)} />}
    </Slate>
  );
}

function ClassDrawing({ c, i, done, onHover }: { c: ClassInfo; i: number; done: number; onHover: (on: boolean) => void }) {
  const [hover, setHover] = useState(false);
  const tilt = [-1.5, 1.2, -0.6, 1.8, -1.1, 0.8][i % 6];
  return (
    <li className="fade-in" style={{ ["--d" as string]: `${2.3 + i * 0.12}s` }}>
      <ZoomLink
        href={`/class/${c.id}`}
        label={`${c.name}: ${c.lessons.length} ${c.lessons.length === 1 ? "lesson" : "lessons"}`}
        className="redraw relative flex flex-col items-center px-2 py-3 text-center"
        onHover={(on) => { setHover(on); onHover(on); }}
      >
        <span className="relative block" style={{ transform: `rotate(${tilt}deg)` }}>
          <ChalkArt name={c.art} className="h-28 w-28" />
          <ChalkCircle show={hover} seed={i + 5} color="yellow" pad="-8% -10%" />
        </span>
        <span className="mt-1 font-chalk text-[1.55rem] font-bold leading-tight text-chalk">{c.name}</span>
        <span className="font-hand text-chalk-dim">
          {c.lessons.length} {c.lessons.length === 1 ? "lesson" : "lessons"}{done ? `, ${done} done` : ""}
        </span>
      </ZoomLink>
    </li>
  );
}

/** First visit: Sage introduces herself and asks two things, on the board. */
function Welcome({ onDone, sage, presence }: { onDone: (p: Profile) => void; sage: React.ReactNode; presence: ReturnType<typeof useSage>["presence"] }) {
  const [name, setName] = useState("");
  const [level, setLevel] = useState<Level | null>(null);
  return (
    <div className="mx-auto grid max-w-[1180px] items-center gap-8 pt-[6vh] lg:grid-cols-[1fr_minmax(260px,380px)]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !level) return;
          presence.shape = "star";
          setTimeout(() => onDone({ name: name.trim(), level }), 700);
          setTimeout(() => { if (presence.shape === "star") presence.shape = null; }, 2600);
        }}
      >
        <p className="write-on font-hand text-[clamp(1.4rem,2.4vw,2rem)] text-chalk-blue" style={{ ["--d" as string]: ".2s" }}>Hi! I&apos;m Sage, your teacher.</p>
        <h1 className="write-on mt-1 font-chalk text-[clamp(2.8rem,7vw,6rem)] font-bold leading-[.95]" style={{ ["--d" as string]: ".7s", ["--dur" as string]: "1.2s" }}>What&apos;s your name?</h1>
        <input
          className="chalk-input fade-in mt-8 max-w-[520px]"
          style={{ ["--d" as string]: "1.6s" }}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={() => (presence.mode = "listening")}
          onBlur={() => (presence.mode = "idle")}
          maxLength={40}
          autoComplete="given-name"
          placeholder="Write it here"
          aria-label="Your first name"
          autoFocus
        />
        <div className="fade-in mt-12" style={{ ["--d" as string]: "1.9s" }}>
          <p className="font-hand text-[clamp(1.3rem,2vw,1.7rem)] text-chalk">And how old are you? <span className="text-chalk-dim">So I pick the right words.</span></p>
          <LevelWords value={level} onChange={setLevel} big />
        </div>
        <button type="submit" disabled={!name.trim() || !level} className="btn-chalk fade-in mt-12 text-lg disabled:opacity-40" style={{ ["--d" as string]: "2.1s" }}>Let&apos;s go</button>
      </form>
      <div className="mx-auto w-[min(70vw,380px)] lg:mx-0 lg:w-full">{sage}</div>
    </div>
  );
}
