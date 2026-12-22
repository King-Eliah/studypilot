"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Board, { INK, roughen, type BoardHandle } from "./Board";
import TeacherOrb, { createPresence } from "./TeacherOrb";
import { doodle, type Doodle } from "@/lesson/doodles";
import { TOPICS, type Topic } from "@/lesson/topics";
import { LEVELS, deleteLesson, listLessons, newLessonId, readProfile, saveLesson, writeProfile, type Profile, type SavedLesson } from "@/lesson/store";
import { MAX_PAGES, readSlides, slideKind, type ParsedDeck } from "@/lesson/slides";
import type { LessonBlueprint, SlideImages } from "@/lesson/blueprint";
import type { Level } from "@/lesson/types";

const SUGGEST: Record<Level, string[]> = {
  child: ["Why is the sky blue?", "How do bees make honey?", "What are dinosaurs?", "How do plants drink?"],
  teen: ["How vaccines work", "Photosynthesis", "Newton's laws of motion", "Why the Roman Empire fell"],
  adult: ["How inflation works", "The basics of machine learning", "How mortgages work", "What causes the seasons"],
};

type Job =
  | { step: "reading"; file: string; done: number; total: number }
  | { step: "writing"; what: string; started: number }
  | { step: "error"; message: string; retry?: () => void };

export default function Library() {
  const router = useRouter();
  const presence = useMemo(() => createPresence(), []);
  const board = useRef<BoardHandle>(null);
  const [profile, setProfile] = useState<Profile>({ name: "", level: "teen" });
  const [ready, setReady] = useState(false);
  const [topic, setTopic] = useState("");
  const [deck, setDeck] = useState<ParsedDeck | null>(null);
  const [focus, setFocus] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const [mine, setMine] = useState<SavedLesson[]>([]);
  const [results, setResults] = useState<Record<string, { score: number; of: number }>>({});
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const p = readProfile();
    if (p) setProfile(p);
    setReady(true);
    listLessons().then(setMine).catch(() => {});
    const r: Record<string, { score: number; of: number }> = {};
    try {
      for (const t of TOPICS) {
        const v = localStorage.getItem(`studypilot.result.${t.id}`);
        if (v) r[t.id] = JSON.parse(v);
      }
    } catch {}
    setResults(r);
  }, []);

  // Sage writes the greeting on the board once we know who's here
  useEffect(() => {
    if (!ready) return;
    let gone = false;
    document.fonts.ready.then(() => {
      if (gone) return;
      const hour = new Date().getHours();
      const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
      board.current?.run([
        { kind: "write", text: profile.name ? `${hello}, ${profile.name}.` : "Hi, I'm Sage.", x: 104, y: 150, size: 58, ink: "blue" },
        { kind: "write", text: "What shall we learn?", x: 100, y: 285, size: 110, font: "title" },
        { kind: "path", d: "M 104 318 C 380 330, 700 310, 960 322", ink: "yellow", width: 7 },
      ]);
    });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const updateProfile = (p: Profile) => {
    setProfile(p);
    writeProfile(p);
  };

  const write = useCallback(
    async (req: { topic?: string; deck?: ParsedDeck }) => {
      const what = req.deck ? req.deck.file : req.topic!;
      setJob({ step: "writing", what, started: Date.now() });
      presence.mode = "listening";
      try {
        const res = await fetch("/api/lesson", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            level: profile.level,
            name: profile.name || undefined,
            topic: req.topic || undefined,
            file: req.deck?.file,
            slides: req.deck?.slides.map((s) => ({ page: s.page, text: s.text, image: s.image?.src.split(",")[1] })),
          }),
        });
        const data = await res.json().catch(() => ({ error: "Sage's lesson writer didn't answer." }));
        if (!res.ok) throw new Error(data.error ?? "Sage couldn't write that lesson.");
        const bp = data.blueprint as LessonBlueprint;
        const used = new Set(bp.scenes.flatMap((s) => (s.block.type === "slide" ? [s.block.page] : [])));
        const images: SlideImages = {};
        for (const s of req.deck?.slides ?? []) if (s.image && used.has(s.page)) images[s.page] = s.image;
        const id = newLessonId();
        await saveLesson({
          id,
          title: bp.title,
          summary: bp.summary,
          level: profile.level,
          source: req.deck ? { kind: "slides", file: req.deck.file, pages: req.deck.slides.length } : { kind: "topic", topic: req.topic! },
          blueprint: bp,
          images,
          createdAt: Date.now(),
        });
        router.push(`/lesson/${id}`);
      } catch (e) {
        presence.mode = "idle";
        setJob({ step: "error", message: (e as Error).message, retry: () => write(req) });
      }
    },
    [profile, presence, router],
  );

  const onFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!slideKind(file)) {
      setJob({ step: "error", message: "Sage can read PDF and PowerPoint (.pptx) files. Save older .ppt files as .pptx or PDF first." });
      return;
    }
    setJob({ step: "reading", file: file.name, done: 0, total: 1 });
    try {
      const d = await readSlides(file, (done, total) => setJob({ step: "reading", file: file.name, done, total }));
      if (!d.slides.some((s) => s.text.trim() || s.image)) throw new Error("Sage couldn't find anything to read in that file.");
      setDeck(d);
      setJob(null);
    } catch (e) {
      setJob({ step: "error", message: (e as Error).message || "Sage couldn't open that file." });
    }
  };

  const featured = TOPICS[0];
  const shelf = TOPICS.slice(1);

  return (
    <main className="relative min-h-screen overflow-x-hidden pb-24">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ background: "radial-gradient(50% 60% at 35% 0%, rgba(244,214,106,.08), transparent 70%)" }} />

      <header className="relative z-10 mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 py-5">
        <Link href="/" className="font-chalk text-2xl font-bold tracking-wide">StudyPilot</Link>
        <label className="flex items-center gap-2 text-sm text-chalk-dim">
          <span className="hidden sm:inline">Who&apos;s learning?</span>
          <input
            value={profile.name}
            onChange={(e) => updateProfile({ ...profile, name: e.target.value.slice(0, 40) })}
            placeholder="Your name"
            autoComplete="given-name"
            className="w-36 rounded-full bg-white/8 px-4 py-2 text-chalk placeholder:text-chalk-dim/60 focus:outline-none focus:ring-2 focus:ring-chalk-yellow/80"
          />
        </label>
      </header>

      {/* the board: ask Sage anything */}
      <section className="relative z-10 mx-auto max-w-[1280px] px-5">
        <div className="relative">
          <Board ref={board} presence={presence} home={{ x: 1300, y: 330 }} height={760}>
            <div className="absolute" style={{ right: "3%", top: "9%", width: "25%", aspectRatio: "1" }}>
              <TeacherOrb presence={presence} className="h-full w-full" />
            </div>
          </Board>
          {/* on phones the controls sit under the board; from tablets up they are written on it */}
          <div className="relative z-20 mt-6 md:pointer-events-none md:absolute md:inset-0 md:mt-0">
            <form
              className="pointer-events-auto md:absolute md:left-[6.3%] md:top-[47%] md:w-[60%]"
              onSubmit={(e) => {
                e.preventDefault();
                if (topic.trim()) write({ topic: topic.trim() });
              }}
            >
              <label htmlFor="ask" className="sr-only">What should Sage teach you?</label>
              <div className="flex items-end gap-3">
                <input
                  id="ask"
                  ref={input}
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    presence.mode = e.target.value ? "listening" : "idle";
                  }}
                  onBlur={() => (presence.mode = "idle")}
                  placeholder="Teach me about…"
                  maxLength={300}
                  className="chalk-input min-w-0 flex-1 font-hand"
                />
                <button type="submit" disabled={!topic.trim()} className="btn-chalk shrink-0 disabled:opacity-40">Teach me</button>
              </div>
              <div className="mt-[3.2%] flex flex-wrap items-center gap-x-1 gap-y-2">
                <span className="mr-1 font-hand text-[clamp(.95rem,1.4vw,1.2rem)] text-chalk-dim">or try</span>
                {SUGGEST[profile.level].map((s) => (
                  <button key={s} type="button" onClick={() => { setTopic(s); input.current?.focus(); }} className="chalk-chip font-hand">
                    {s}
                  </button>
                ))}
              </div>
            </form>
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3 md:absolute md:bottom-[9%] md:left-[6.3%] md:mt-0">
              <span className="font-hand text-[clamp(1rem,1.5vw,1.3rem)] text-chalk">Teach me as a</span>
              <div role="radiogroup" aria-label="Teach me as a" className="inline-flex rounded-full bg-black/30 p-1 shadow-[inset_0_0_0_1.5px_rgba(238,235,225,.16)]">
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    role="radio"
                    aria-checked={profile.level === l.id}
                    onClick={() => updateProfile({ ...profile, level: l.id })}
                    className={`rounded-full px-4 py-1.5 transition-colors ${profile.level === l.id ? "bg-chalk font-semibold text-[#16201c]" : "text-chalk-dim hover:text-chalk"}`}
                  >
                    {l.label} <span className={`text-xs ${profile.level === l.id ? "text-[#16201c]/70" : "text-chalk-dim/70"}`}>{l.ages}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto mt-16 grid max-w-[1280px] gap-12 px-5 lg:grid-cols-[1fr_400px]">
        {/* the shelf */}
        <section aria-labelledby="shelf">
          <h2 id="shelf" className="font-chalk text-[2.2rem] font-bold leading-none">On the shelf</h2>
          <p className="mt-2 max-w-[52ch] text-chalk-dim">Each lesson is written three times, for kids, teens and adults. Sage teaches the one that fits you.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <SlateCard topic={featured} wide result={results[featured.id]} note="Lesson 1. Watch this one first." />
            {shelf.map((t) => (
              <SlateCard key={t.id} topic={t} result={results[t.id]} />
            ))}
          </div>
        </section>

        {/* your slides */}
        <section aria-labelledby="slides" className="lg:sticky lg:top-6 lg:self-start lg:pt-2">
          <SlidesPaper
            deck={deck}
            focus={focus}
            setFocus={setFocus}
            onFiles={onFiles}
            onClear={() => setDeck(null)}
            onTeach={() => deck && write({ deck, topic: focus.trim() || undefined })}
          />
        </section>
      </div>

      {mine.length > 0 && (
        <section aria-labelledby="mine" className="relative z-10 mx-auto mt-16 max-w-[1280px] px-5">
          <h2 id="mine" className="font-chalk text-[2.2rem] font-bold leading-none">Lessons Sage wrote for you</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((l) => (
              <li key={l.id} className="group relative rounded-xl bg-room-2 p-5 shadow-[inset_0_0_0_1px_rgba(238,235,225,.08)] transition-shadow hover:shadow-[inset_0_0_0_1.5px_rgba(244,214,106,.5)]">
                <p className="font-hand text-chalk-blue">
                  {l.source.kind === "slides" ? `From ${l.source.file}` : "You asked"} · for {LEVELS.find((x) => x.id === l.level)?.label.toLowerCase()}s
                </p>
                <Link href={`/lesson/${l.id}`} className="mt-1 block font-chalk text-2xl font-bold leading-tight after:absolute after:inset-0">
                  {l.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-[0.95rem] text-chalk-dim">{l.summary}</p>
                <button
                  onClick={async () => {
                    await deleteLesson(l.id);
                    setMine((m) => m.filter((x) => x.id !== l.id));
                  }}
                  className="relative z-10 mt-3 text-sm text-chalk-dim underline-offset-4 hover:text-chalk-pink hover:underline"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {job && <JobOverlay job={job} onClose={() => setJob(null)} />}

      <style>{`
        .chalk-input{background:transparent;border:0;border-bottom:3px solid rgba(238,235,225,.55);color:var(--chalk);font-size:clamp(1.4rem,2.9vw,2.6rem);line-height:1.2;padding:.1em .1em .15em;border-radius:0}
        .chalk-input::placeholder{color:rgba(238,235,225,.38)}
        .chalk-input:focus{outline:none;border-bottom-color:var(--chalk-yellow)}
        .chalk-chip{font-size:clamp(.95rem,1.4vw,1.2rem);color:var(--chalk);padding:.1em .6em;border-radius:999px;box-shadow:inset 0 0 0 1.5px rgba(238,235,225,.22);transition:box-shadow .15s,color .15s}
        .chalk-chip:hover{box-shadow:inset 0 0 0 1.5px rgba(244,214,106,.8);color:var(--chalk-yellow)}
      `}</style>
    </main>
  );
}

/** A built-in lesson as a small slate with its chalk drawing. The drawing redraws on hover. */
function SlateCard({ topic, wide, result, note }: { topic: Topic; wide?: boolean; result?: { score: number; of: number }; note?: string }) {
  const href = topic.id === "how-to-study" ? "/lesson" : `/lesson/${topic.id}`;
  return (
    <Link
      href={href}
      className={`slate-card group relative flex overflow-hidden rounded-[10px] p-[9px] ${wide ? "sm:col-span-2" : ""}`}
      style={{ background: "linear-gradient(160deg,#a9ada3,#6f746b 45%,#555a52)" }}
    >
      <div className={`relative flex w-full gap-4 rounded-[3px] bg-slate p-5 ${wide ? "flex-col sm:flex-row sm:items-center sm:p-7" : "flex-col"}`} style={{ backgroundImage: "radial-gradient(120% 90% at 20% 0%, rgba(255,255,240,.08), transparent 60%)" }}>
        <ChalkArt name={topic.art} className={wide ? "h-36 w-36 shrink-0 sm:order-2 sm:ml-auto sm:h-44 sm:w-44" : "absolute right-3 top-3 h-24 w-24 opacity-90"} />
        <div className={wide ? "sm:max-w-[60%]" : "pr-20"}>
          <p className="font-hand text-[1.05rem]" style={{ color: wide ? INK.yellow : INK.blue }}>{topic.subject}</p>
          <h3 className={`font-chalk font-bold leading-[1.05] ${wide ? "text-[2.4rem]" : "text-[1.75rem]"}`}>{topic.title}</h3>
          <p className="mt-2 text-[0.98rem] leading-snug text-chalk/80">{topic.blurb}</p>
          {note && <p className="mt-3 text-sm text-chalk-dim">{note}</p>}
          {result && (
            <p className="mt-3 font-hand text-chalk-yellow">
              Recalled {result.score} of {result.of} last time
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

function ChalkArt({ name, className }: { name: Doodle; className?: string }) {
  const parts = useMemo(
    () =>
      doodle(name, 100, 100, 176).map((a, i) =>
        a.kind === "path" ? { ...a, d: roughen(a.d, a.width ?? 5, 0.8, i * 7 + 3) } : a,
      ),
    [name],
  );
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <defs>
        <filter id={`glow-${name}`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g filter={`url(#glow-${name})`}>
        {parts.map((a, i) =>
          a.kind === "path" ? (
            <path key={i} d={a.d} pathLength={1} className="chalk-line" fill="none" stroke={INK[a.ink ?? "white"]} strokeWidth={(a.width ?? 5) * 0.9} strokeLinecap="round" strokeLinejoin="round" />
          ) : a.kind === "write" ? (
            <text key={i} x={a.x} y={a.y} fontSize={a.size} textAnchor="middle" fill={INK[a.ink ?? "white"]} style={{ fontFamily: "var(--font-chalk)", fontWeight: 700 }}>
              {a.text}
            </text>
          ) : null,
        )}
      </g>
      <style>{`
        .chalk-line{stroke-dasharray:1 1;stroke-dashoffset:0}
        .slate-card:hover .chalk-line,.slate-card:focus-visible .chalk-line{animation:redraw 1.1s ease-in-out}
        @keyframes redraw{0%{stroke-dashoffset:1}100%{stroke-dashoffset:0}}
      `}</style>
    </svg>
  );
}

/** Uploading slides: a sheet of paper taped to the wall. */
function SlidesPaper({
  deck,
  focus,
  setFocus,
  onFiles,
  onClear,
  onTeach,
}: {
  deck: ParsedDeck | null;
  focus: string;
  setFocus: (s: string) => void;
  onFiles: (f: FileList | null) => void;
  onClear: () => void;
  onTeach: () => void;
}) {
  const [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="relative rotate-[0.6deg]">
      <span aria-hidden className="absolute -top-3 left-8 z-10 h-7 w-24 -rotate-6 bg-[rgba(240,232,200,.55)] shadow-sm" />
      <span aria-hidden className="absolute -top-3 right-8 z-10 h-7 w-24 rotate-[8deg] bg-[rgba(240,232,200,.55)] shadow-sm" />
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}
        className="relative rounded-[4px] bg-[#f3efe4] p-6 text-[#1f2a26] shadow-[0_30px_60px_-25px_rgba(0,0,0,.8)]"
        style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, rgba(80,120,160,.16) 31px 32px)", backgroundPosition: "0 18px" }}
      >
        <h2 id="slides" className="font-hand text-[2rem] font-bold leading-tight">Learn from your slides</h2>
        <p className="mt-1 text-[0.98rem] leading-snug text-[#3b4843]">
          Got a lecture deck or class notes? Drop them here and Sage will teach them to you, at your level, then quiz you.
        </p>

        {!deck ? (
          <button
            type="button"
            onClick={() => file.current?.click()}
            className={`mt-5 flex w-full flex-col items-center gap-2 rounded-lg border-[2.5px] border-dashed px-4 py-9 text-center transition-colors ${over ? "border-[#c9532e] bg-[#c9532e]/8" : "border-[#1f2a26]/30 hover:border-[#1f2a26]/60"}`}
          >
            <svg width="44" height="44" viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 8h20l8 8v24H10z" />
              <path d="M30 8v8h8M24 34V20M18 26l6-6 6 6" />
            </svg>
            <span className="text-lg font-bold">Drop a PDF or PowerPoint</span>
            <span className="text-sm text-[#3b4843]">or click to choose a file. Up to {MAX_PAGES} slides. It stays on your device until Sage reads it.</span>
          </button>
        ) : (
          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate font-bold">{deck.file}</p>
              <button onClick={onClear} className="shrink-0 text-sm text-[#3b4843] underline underline-offset-4 hover:text-[#1f2a26]">Change</button>
            </div>
            <p className="text-sm text-[#3b4843]">
              {deck.slides.length} slides{deck.totalPages > deck.slides.length ? ` (the first ${deck.slides.length} of ${deck.totalPages})` : ""}
            </p>
            <ul className="mt-3 grid grid-cols-4 gap-2">
              {deck.slides.slice(0, 8).map((s, i) => (
                <li key={s.page} className="relative bg-white p-[3px] shadow-md" style={{ transform: `rotate(${[-2, 1.5, -1, 2.2, 1, -1.8, 2, -1.2][i]}deg)` }}>
                  {s.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.image.src} alt={`Slide ${s.page}`} className="aspect-[4/3] w-full bg-white object-contain" />
                  ) : (
                    <span className="grid aspect-[4/3] place-items-center text-xs">Slide {s.page}</span>
                  )}
                </li>
              ))}
            </ul>
            <label className="mt-5 grid gap-1">
              <span className="text-sm font-semibold">Anything to focus on? (optional)</span>
              <input
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                maxLength={200}
                placeholder="e.g. I don't get the part about enzymes"
                className="rounded-md bg-white px-3 py-2 text-[#1f2a26] shadow-[inset_0_0_0_1.5px_rgba(31,42,38,.2)] placeholder:text-[#1f2a26]/40 focus:outline-none focus:ring-2 focus:ring-[#c9532e]"
              />
            </label>
            <button onClick={onTeach} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1f2a26] px-5 py-3 font-bold text-[#f3efe4] transition-transform hover:-translate-y-px">
              Teach me these slides
            </button>
          </div>
        )}
        <input
          ref={file}
          type="file"
          accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          className="hidden"
          onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }}
        />
      </div>
    </div>
  );
}

function JobOverlay({ job, onClose }: { job: Job; onClose: () => void }) {
  const presence = useMemo(() => createPresence(), []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    presence.mode = job.step === "error" ? "idle" : job.step === "writing" ? "drawing" : "listening";
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [job.step, presence]);
  const secs = job.step === "writing" ? Math.round((now - job.started) / 1000) : 0;
  return (
    <div role="dialog" aria-modal="true" aria-live="polite" className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,16,14,.86)] px-6 backdrop-blur-sm">
      <div className="flex w-full max-w-[880px] flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
        <div className="aspect-square w-[min(300px,60vw)] shrink-0">
          <TeacherOrb presence={presence} className="h-full w-full" />
        </div>
        <div className="min-w-0">
          {job.step === "reading" && (
            <>
              <p className="font-hand text-xl text-chalk-blue">Reading {job.file}</p>
              <h2 className="font-chalk text-[clamp(2rem,4vw,3rem)] font-bold leading-tight">Page {job.done} of {job.total}</h2>
            </>
          )}
          {job.step === "writing" && (
            <>
              <p className="max-w-[40ch] truncate font-hand text-xl text-chalk-blue">{job.what}</p>
              <h2 className="font-chalk text-[clamp(2rem,4vw,3rem)] font-bold leading-tight">Sage is writing your lesson</h2>
              <p className="mt-2 text-chalk-dim">
                Planning the board, the words and a quiz. This usually takes under a minute{secs > 4 ? ` (${secs}s so far)` : ""}.
              </p>
            </>
          )}
          {job.step === "error" && (
            <>
              <p className="font-hand text-xl text-chalk-pink">That didn&apos;t work</p>
              <h2 className="font-chalk text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold leading-tight">{job.message}</h2>
              <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                {job.retry && <button onClick={job.retry} className="btn-chalk">Try again</button>}
                <button onClick={onClose} className="btn-ghost">Close</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
