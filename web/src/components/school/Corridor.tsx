"use client";

// The school: what you see before you walk into a classroom. Sage says hello, offers to pick up
// where you left off, and your classes stand along the corridor as doors.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Teacher from "../Teacher";
import { createPresence } from "../TeacherOrb";
import SchoolHeader from "./SchoolHeader";
import Onboarding from "./Onboarding";
import { DoorFace } from "./Door";
import ChalkArt, { chalkArtCss } from "./ChalkArt";
import EnterLink from "./EnterLink";
import SlidesPaper from "./SlidesPaper";
import JobOverlay from "./JobOverlay";
import NewClassDialog from "./NewClassDialog";
import { useProfile } from "./useProfile";
import { useLessonWriter } from "./useLessonWriter";
import { BUILT_IN, createClass, listClasses, readLast, readResult, type ClassInfo, type LastLesson, type Result } from "@/lesson/classes";
import type { ParsedDeck } from "@/lesson/slides";

export default function Corridor() {
  const { profile, setProfile, loaded } = useProfile();
  const [classes, setClasses] = useState<ClassInfo[]>(BUILT_IN);
  const [last, setLast] = useState<LastLesson | null>(null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [deck, setDeck] = useState<ParsedDeck | null>(null);
  const [newClass, setNewClass] = useState(false);
  const writer = useLessonWriter(profile ?? { name: "", level: "teen" });
  const presence = useMemo(() => createPresence(), []);

  useEffect(() => {
    setLast(readLast());
    listClasses().then((cs) => {
      setClasses(cs);
      const r: Record<string, Result> = {};
      for (const c of cs) for (const l of c.lessons) { const v = readResult(l.id); if (v) r[l.id] = v; }
      setResults(r);
    }).catch(() => {});
  }, []);

  if (!loaded) return <main className="school"><SchoolHeader profile={null} onProfile={setProfile} /></main>;
  if (!profile?.name) {
    return (
      <main className="school">
        <SchoolHeader profile={null} onProfile={setProfile} />
        <Onboarding onDone={setProfile} />
      </main>
    );
  }

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const classOf = (lessonId: string) => classes.find((c) => c.lessons.some((l) => l.id === lessonId));
  const lastClass = last ? classOf(last.id) : undefined;
  const lastLesson = lastClass?.lessons.find((l) => l.id === last?.id);
  const finishedLast = last && results[last.id] && (results[last.id].at ?? 0) >= last.at;
  const cont = lastLesson && last && !finishedLast
    ? { lesson: lastLesson, cls: lastClass!, line: `Chapter ${Math.min(last.of, last.scene + 1)} of ${last.of}`, scene: last.scene, of: last.of }
    : { lesson: BUILT_IN[0].lessons[0], cls: BUILT_IN[0], line: "Lesson 1 for everyone. It makes every other class easier.", scene: 0, of: 0 };
  const note = lastLesson && last && !finishedLast
    ? `Shall we finish ${lastLesson.title.toLowerCase().startsWith("how") ? "“" + lastLesson.title + "”" : lastLesson.title.toLowerCase()}? We stopped at chapter ${Math.min(last.of, last.scene + 1)}.`
    : results["how-to-study"]
      ? "Pick a class, or ask me about anything you're curious about."
      : "New here? Start with how to actually study. Then pick any class you like.";
  const scored = classes.flatMap((c) => c.lessons.filter((l) => results[l.id]).map((l) => ({ l, c, r: results[l.id] })));
  scored.sort((a, b) => (b.r.at ?? 0) - (a.r.at ?? 0));

  const teachSlides = (focus: string, into: string) => {
    if (!deck) return;
    const name = deck.file.replace(/\.[^.]+$/, "");
    writer.write({ deck, topic: focus || undefined, classId: into === "new" ? async () => (await createClass(name)).id : into });
  };

  return (
    <main className="school overflow-x-hidden pb-24">
      <style>{chalkArtCss}</style>
      <SchoolHeader profile={profile} onProfile={setProfile} />

      {/* Sage at the front desk */}
      <section className="mx-auto max-w-[1180px] px-5">
        <div className="relative grid items-end gap-2 md:grid-cols-[1fr_250px]">
          <div className="pb-8 pt-6 md:pb-12">
            <h1 className="text-[clamp(2.4rem,5.4vw,4.2rem)] font-bold leading-[1.02] tracking-[-0.025em]">{hello}, {profile.name}.</h1>
            <p className="mt-3 max-w-[40ch] font-hand text-[clamp(1.3rem,2.2vw,1.7rem)] leading-snug text-ink-soft">{note}</p>
          </div>
          <div className="relative hidden h-[300px] md:block" style={{ aspectRatio: "320 / 440" }}>
            <Teacher presence={presence} className="absolute inset-x-0 -bottom-6 h-[330px] w-full" style={{ filter: "drop-shadow(0 14px 16px rgba(20,33,28,.22))" }} />
          </div>
        </div>

        {/* the desk: pick up where you left off */}
        <div className="relative z-10 flex flex-col gap-5 rounded-[18px] bg-[#f9fbf8] p-3 shadow-[0_30px_50px_-30px_rgba(20,33,28,.5),0_0_0_1px_rgba(20,33,28,.08)] sm:flex-row sm:items-center sm:p-4 sm:pr-6">
          <EnterLink href={cont.lesson.href} label={`Enter the classroom: ${cont.lesson.title}`} className="redraw board-frame block shrink-0 !p-[7px] !shadow-[0_12px_24px_-14px_rgba(0,0,0,.6)] sm:w-[300px]">
            <div className="board-surface grid !aspect-[16/8] place-items-center">
              <div className="flex w-full items-center gap-3 px-5">
                <ChalkArt name={cont.lesson.art} className="h-20 w-20 shrink-0" />
                <p className="font-chalk text-[1.45rem] font-bold leading-[1.05] text-chalk">{cont.lesson.title}</p>
              </div>
            </div>
          </EnterLink>
          <div className="min-w-0 flex-1 px-2 sm:px-0">
            <p className="text-sm font-semibold text-ink-soft">{cont.cls.name}</p>
            <h2 className="text-[1.6rem] font-bold leading-tight tracking-[-0.01em]">{cont.lesson.title}</h2>
            <p className="mt-1 text-ink-soft">{cont.line}</p>
            {cont.of > 0 && (
              <div className="mt-3 flex max-w-[320px] gap-1.5" aria-hidden>
                {Array.from({ length: cont.of }, (_, i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i < cont.scene ? "bg-[#2f4a40]" : i === cont.scene ? "bg-chalk-yellow" : "bg-[#2f4a40]/15"}`} />
                ))}
              </div>
            )}
          </div>
          <EnterLink href={cont.lesson.href} className="btn-enter mx-2 mb-2 shrink-0 sm:m-0">
            {cont.of > 0 ? "Back to class" : "Enter the classroom"}
          </EnterLink>
        </div>
      </section>

      {/* the corridor: one door per class */}
      <section aria-labelledby="classes" className="corridor mt-16 pt-2">
        <div className="mx-auto max-w-[1180px] px-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="classes" className="text-[1.9rem] font-bold tracking-[-0.015em]">Your classes</h2>
              <p className="text-ink-soft">Every lesson is taught at your level. Open a door to see what&apos;s inside.</p>
            </div>
            <button onClick={() => setNewClass(true)} className="btn-ink shrink-0">New class</button>
          </div>
          <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] items-end gap-x-6 gap-y-10 pb-[18px] sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
            {classes.map((c) => {
              const done = c.lessons.filter((l) => results[l.id]).length;
              return (
                <li key={c.id}>
                  <Link href={`/class/${c.id}`} className="door redraw" aria-label={`${c.name}: ${c.lessons.length} lessons`}>
                    <DoorFace name={c.name} color={c.color} art={c.art} />
                  </Link>
                  <p className="sr-only">{c.lessons.length} lessons, {done} done</p>
                </li>
              );
            })}
            <li>
              <button onClick={() => setNewClass(true)} className="door door-new w-full text-left" aria-label="Start a new class">
                <DoorFace name="New class" color="transparent">
                  <svg width="56" height="56" viewBox="0 0 24 24" aria-hidden fill="none" stroke="#14211c" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                </DoorFace>
              </button>
            </li>
          </ul>
        </div>
      </section>

      <div className="mx-auto mt-16 grid max-w-[1180px] gap-12 px-5 lg:grid-cols-[1fr_380px]">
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
          <h2 id="progress" className="text-[1.5rem] font-bold tracking-[-0.01em]">How you&apos;re doing</h2>
          {scored.length === 0 ? (
            <p className="mt-2 max-w-[36ch] text-ink-soft">Every lesson ends with a short quiz where you answer from memory. Your scores show up here.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {scored.slice(0, 6).map(({ l, c, r }) => (
                <li key={l.id} className="flex items-center gap-4 rounded-2xl bg-white/70 px-4 py-3 shadow-[inset_0_0_0_1px_rgba(20,33,28,.08)]">
                  <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{l.title}</p>
                    <p className="text-sm text-ink-soft">Recalled {r.score} of {r.of}</p>
                  </div>
                  <span className="flex gap-1" aria-hidden>
                    {Array.from({ length: r.of }, (_, i) => <span key={i} className={`h-3 w-3 rounded-full ${i < r.score ? "bg-[#2f4a40]" : "bg-[#2f4a40]/15"}`} />)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {newClass && (
        <NewClassDialog
          level={profile.level}
          onClose={() => setNewClass(false)}
          onWrite={(topic) => {
            setNewClass(false);
            writer.write({ topic, classId: async () => (await createClass(topic)).id });
          }}
          onSlides={() => { setNewClass(false); document.getElementById("slides")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
        />
      )}
      {writer.job && <JobOverlay job={writer.job} onClose={() => writer.setJob(null)} />}
    </main>
  );
}
