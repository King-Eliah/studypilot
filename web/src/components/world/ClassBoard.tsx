"use client";

// A class, closer up: its name in big chalk, its lessons as a numbered list, and room to ask Sage
// for another. Sage turns into the class's drawing, and into each lesson's as you point at it.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import TeacherOrb from "../TeacherOrb";
import Slate from "./Slate";
import ChalkArt, { chalkArtCss } from "./ChalkArt";
import { Tally } from "./ChalkCircle";
import ZoomLink from "./ZoomLink";
import JobOverlay from "./JobOverlay";
import { useProfile } from "./useProfile";
import { useLessonWriter } from "./useLessonWriter";
import { useSage } from "./useSage";
import { deleteClass, getClass, readResult, type ClassInfo, type Result } from "@/lesson/classes";
import { deleteLesson, LEVELS } from "@/lesson/store";

export default function ClassBoard({ id }: { id: string }) {
  const router = useRouter();
  const { profile, setProfile } = useProfile();
  const { presence, spot } = useSage();
  const [cls, setCls] = useState<ClassInfo | null | undefined>(undefined);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [topic, setTopic] = useState("");
  const writer = useLessonWriter(profile ?? { name: "", level: "teen" });

  useEffect(() => {
    getClass(id).then((c) => {
      setCls(c ?? null);
      const r: Record<string, Result> = {};
      for (const l of c?.lessons ?? []) { const v = readResult(l.id); if (v) r[l.id] = v; }
      setResults(r);
    }).catch(() => setCls(null));
  }, [id]);

  useEffect(() => {
    if (!cls) return;
    document.title = `${cls.name} · StudyPilot`;
    presence.shape = cls.art;
    const t = setTimeout(() => { if (presence.shape === cls.art) presence.shape = null; }, 3200);
    return () => clearTimeout(t);
  }, [cls, presence]);

  useEffect(() => {
    if (writer.job?.step === "writing") presence.shape = "bulb";
  }, [writer.job, presence]);

  const level = LEVELS.find((l) => l.id === (profile?.level ?? "teen"))!;

  return (
    <Slate profile={profile} onProfile={setProfile} arrive>
      <style>{chalkArtCss}</style>
      <div className="mx-auto grid max-w-[1320px] gap-x-12 lg:grid-cols-[1fr_minmax(240px,320px)]">
        <div className="min-w-0">
          <Link href="/app" className="mt-6 inline-flex items-center gap-2 font-hand text-[1.25rem] text-chalk-dim hover:text-chalk">
            <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden><path d="M 32 10 C 22 9, 12 11, 3 10 M 10 3 L 3 10 L 10 17" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            All classes
          </Link>

          {cls === null && (
            <section className="pt-16">
              <h1 className="font-chalk text-[clamp(2.4rem,6vw,4.6rem)] font-bold leading-none">This class isn&apos;t on this board.</h1>
              <p className="mt-4 max-w-[46ch] font-hand text-[1.3rem] text-chalk-dim">Classes you start are kept in this browser. It may have been made on another device, or rubbed out.</p>
            </section>
          )}

          {cls && (
            <>
              <section className="relative pt-8">
                <div className="float-right -mr-2 ml-2 w-[28vw] max-w-[160px] lg:hidden">
                  <div className="aspect-square"><TeacherOrb presence={presence} className="h-full w-full" /></div>
                </div>
                <h1 className="write-on font-chalk text-[clamp(3rem,8vw,6.6rem)] font-bold leading-[.92]" style={{ ["--d" as string]: ".35s", ["--dur" as string]: "1.1s" }}>{cls.name}</h1>
                <svg viewBox="0 0 600 20" className="mt-2 h-4 w-[min(420px,70%)] overflow-visible" aria-hidden>
                  <path d="M 4 10 C 160 16, 360 4, 596 11" pathLength={1} className="chalk-draw" fill="none" stroke="#f4d66a" strokeWidth="6" strokeLinecap="round" style={{ ["--d" as string]: "1.3s" }} />
                </svg>
                {cls.blurb && <p className="fade-in mt-5 max-w-[44ch] font-hand text-[clamp(1.25rem,2vw,1.6rem)] leading-snug text-chalk" style={{ ["--d" as string]: "1.4s" }}>{cls.blurb}</p>}
                <p className="fade-in mt-3 font-hand text-[1.15rem] text-chalk-dim" style={{ ["--d" as string]: "1.5s" }}>
                  I&apos;ll teach every lesson here for {level.id === "adult" ? "an adult" : `a ${level.label.toLowerCase()}`}.
                </p>
              </section>

              <section aria-labelledby="lessons" className="mt-14">
                <h2 id="lessons" className="sr-only">Lessons</h2>
                {cls.lessons.length === 0 ? (
                  <p className="font-hand text-[1.3rem] text-chalk-dim">No lessons yet. Ask me for the first one below.</p>
                ) : (
                  <ol className="grid">
                    {cls.lessons.map((l, i) => {
                      const r = results[l.id];
                      return (
                        <li key={l.id} className="fade-in border-b-2 border-dashed border-chalk/10 last:border-0" style={{ ["--d" as string]: `${1.6 + i * 0.15}s` }}>
                          <div className="group flex items-center gap-4 py-5 sm:gap-6">
                            <span className="w-10 shrink-0 text-center font-chalk text-[2.6rem] font-bold leading-none text-chalk-blue">{i + 1}</span>
                            <ZoomLink
                              href={l.href}
                              label={`Start the lesson: ${l.title}`}
                              className="redraw flex min-w-0 flex-1 items-center gap-4 sm:gap-6"
                              onHover={(on) => (presence.shape = on ? l.art : null)}
                            >
                              <ChalkArt name={l.art} className="hidden h-20 w-20 shrink-0 sm:block" />
                              <span className="min-w-0">
                                <span className="block font-chalk text-[clamp(1.6rem,2.8vw,2.3rem)] font-bold leading-tight text-chalk group-hover:text-chalk-yellow">{l.title}</span>
                                <span className="mt-0.5 line-clamp-2 block max-w-[52ch] text-chalk-dim">{l.blurb}</span>
                              </span>
                            </ZoomLink>
                            {r && <span className="hidden shrink-0 sm:block"><Tally score={r.score} of={r.of} /></span>}
                            {cls.mine && (
                              <button
                                onClick={async () => { await deleteLesson(l.id); setCls({ ...cls, lessons: cls.lessons.filter((x) => x.id !== l.id) }); }}
                                className="shrink-0 font-hand text-chalk-dim opacity-0 transition-opacity hover:text-chalk-pink focus:opacity-100 group-hover:opacity-100"
                              >
                                rub out
                              </button>
                            )}
                            <ZoomLink href={l.href} className="btn-chalk shrink-0 !px-5 !py-2.5" label={`Start: ${l.title}`}>{r ? "Again" : "Start"}</ZoomLink>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              <section aria-labelledby="add" className="mt-16 max-w-[760px]">
                <h2 id="add" className="font-hand text-[1.6rem] text-chalk-dim">Another lesson for {cls.name}?</h2>
                <form className="mt-2 flex items-end gap-4" onSubmit={(e) => { e.preventDefault(); if (topic.trim()) writer.write({ topic: topic.trim(), classId: cls.id }); }}>
                  <input
                    className="chalk-input min-w-0 flex-1"
                    value={topic}
                    onChange={(e) => { setTopic(e.target.value); presence.mode = e.target.value ? "listening" : "idle"; }}
                    onBlur={() => (presence.mode = "idle")}
                    maxLength={300}
                    placeholder="Teach me about…"
                    aria-label={`Ask Sage for a lesson in ${cls.name}`}
                  />
                  <button type="submit" disabled={!topic.trim()} className="btn-chalk shrink-0 disabled:opacity-40">Write it</button>
                </form>
                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 font-hand text-[1.2rem] text-chalk-dim underline decoration-dashed underline-offset-4 hover:text-chalk">
                  or teach me from my slides (PDF or PowerPoint)
                  <input
                    type="file"
                    className="sr-only"
                    accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    onChange={async (e) => {
                      const d = await writer.readFile(e.target.files);
                      e.target.value = "";
                      if (d) writer.write({ deck: d, classId: cls.id });
                    }}
                  />
                </label>
                {cls.mine && cls.id !== "my-lessons" && (
                  <button
                    onClick={async () => {
                      if (!confirm(`Rub out the class "${cls.name}" and its lessons?`)) return;
                      await Promise.all(cls.lessons.map((l) => deleteLesson(l.id)));
                      await deleteClass(cls.id);
                      router.push("/app");
                    }}
                    className="mt-12 block font-hand text-chalk-dim hover:text-chalk-pink"
                  >
                    Rub out this class
                  </button>
                )}
              </section>
            </>
          )}
        </div>
        <aside className="hidden lg:block" aria-hidden>
          <div ref={spot} className="sticky top-[8vh] mt-8 aspect-square w-full">
            <TeacherOrb presence={presence} className="h-full w-full" />
          </div>
        </aside>
      </div>
      {writer.job && <JobOverlay job={writer.job} onClose={() => writer.setJob(null)} />}
    </Slate>
  );
}
