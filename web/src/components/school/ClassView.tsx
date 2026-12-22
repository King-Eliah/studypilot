"use client";

// One class: its door, its lessons in order, and a way to ask Sage for another lesson in it.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SchoolHeader from "./SchoolHeader";
import { DoorFace } from "./Door";
import ChalkArt, { chalkArtCss } from "./ChalkArt";
import EnterLink from "./EnterLink";
import JobOverlay from "./JobOverlay";
import { useProfile } from "./useProfile";
import { useLessonWriter } from "./useLessonWriter";
import { deleteClass, getClass, readResult, type ClassInfo, type Result } from "@/lesson/classes";
import { deleteLesson, LEVELS } from "@/lesson/store";

export default function ClassView({ id }: { id: string }) {
  const router = useRouter();
  const { profile, setProfile } = useProfile();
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
    if (cls) document.title = `${cls.name} · StudyPilot`;
  }, [cls]);

  const level = LEVELS.find((l) => l.id === (profile?.level ?? "teen"))!;

  return (
    <main className="school pb-24">
      <style>{chalkArtCss}</style>
      <SchoolHeader profile={profile} onProfile={setProfile} />
      <div className="mx-auto max-w-[1180px] px-5">
        <Link href="/app" className="inline-flex items-center gap-2 text-ink-soft hover:text-ink">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
          All classes
        </Link>

        {cls === null && (
          <div className="py-20">
            <h1 className="text-[2.4rem] font-bold tracking-[-0.02em]">This class isn&apos;t here.</h1>
            <p className="mt-2 text-ink-soft">Classes you make are kept in this browser. It may have been made on another device, or deleted.</p>
            <Link href="/app" className="btn-ink mt-6">Back to your classes</Link>
          </div>
        )}

        {cls && (
          <>
            <section className="mt-6 grid items-end gap-8 sm:grid-cols-[180px_1fr] md:grid-cols-[210px_1fr] md:gap-12">
              <div className="door redraw hidden w-full sm:block" aria-hidden>
                <DoorFace name={cls.name} color={cls.color} art={cls.art} />
              </div>
              <div className="pb-2">
                <h1 className="text-[clamp(2.4rem,5vw,3.8rem)] font-bold leading-[1.02] tracking-[-0.025em]">{cls.name}</h1>
                {cls.blurb && <p className="mt-2 max-w-[48ch] text-[1.1rem] text-ink-soft">{cls.blurb}</p>}
                <p className="mt-4 font-hand text-[1.35rem] text-ink-soft">
                  I&apos;ll teach every lesson here for {level.id === "adult" ? "an adult" : `a ${level.label.toLowerCase()}`}. You can change that from your name, top right.
                </p>
              </div>
            </section>

            <section aria-labelledby="lessons" className="mt-10 border-t-[3px] border-[var(--rail)] pt-8">
              <h2 id="lessons" className="sr-only">Lessons</h2>
              {cls.lessons.length === 0 ? (
                <p className="text-ink-soft">No lessons yet. Ask Sage for the first one below.</p>
              ) : (
                <ol className="grid gap-3">
                  {cls.lessons.map((l, i) => {
                    const r = results[l.id];
                    return (
                      <li key={l.id} className="redraw group flex flex-wrap items-center gap-4 rounded-2xl bg-[#f9fbf8] p-3 pr-4 shadow-[0_0_0_1px_rgba(20,33,28,.08)] sm:flex-nowrap sm:gap-5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--wall-low)] font-bold">{i + 1}</span>
                        <span className="grid h-16 w-20 shrink-0 place-items-center rounded-md bg-slate shadow-[inset_0_0_10px_rgba(0,0,0,.45),0_0_0_3px_#8a8f86]">
                          <ChalkArt name={l.art} className="h-14 w-14" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[1.25rem] font-bold leading-tight">{l.title}</h3>
                          <p className="line-clamp-2 text-ink-soft">{l.blurb}</p>
                          {r && <p className="mt-0.5 text-sm font-semibold text-[#2f4a40]">Recalled {r.score} of {r.of} last time</p>}
                        </div>
                        {cls.mine && (
                          <button
                            onClick={async () => {
                              await deleteLesson(l.id);
                              setCls({ ...cls, lessons: cls.lessons.filter((x) => x.id !== l.id) });
                            }}
                            className="text-sm text-ink-soft underline-offset-4 opacity-0 transition-opacity hover:text-[#8a3f35] hover:underline focus:opacity-100 group-hover:opacity-100"
                          >
                            Delete
                          </button>
                        )}
                        <EnterLink href={l.href} className="btn-enter shrink-0" label={`Enter the classroom: ${l.title}`}>
                          {r ? "Again" : "Enter"}
                        </EnterLink>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <section aria-labelledby="add" className="mt-12 max-w-[720px]">
              <h2 id="add" className="text-[1.4rem] font-bold tracking-[-0.01em]">Add a lesson to {cls.name}</h2>
              <form
                className="mt-3 flex flex-col gap-2 sm:flex-row"
                onSubmit={(e) => { e.preventDefault(); if (topic.trim()) writer.write({ topic: topic.trim(), classId: cls.id }); }}
              >
                <input className="field" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={300} placeholder="Ask Sage for a lesson on…" aria-label={`Ask Sage for a lesson in ${cls.name}`} />
                <button type="submit" disabled={!topic.trim()} className="btn-ink shrink-0">Write it</button>
              </form>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-ink-soft underline underline-offset-4 hover:text-ink">
                Or teach me from slides (PDF or PowerPoint)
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
                    if (!confirm(`Delete the class "${cls.name}" and its lessons?`)) return;
                    await Promise.all(cls.lessons.map((l) => deleteLesson(l.id)));
                    await deleteClass(cls.id);
                    router.push("/app");
                  }}
                  className="mt-10 block text-sm text-ink-soft underline underline-offset-4 hover:text-[#8a3f35]"
                >
                  Delete this class
                </button>
              )}
            </section>
          </>
        )}
      </div>
      {writer.job && <JobOverlay job={writer.job} onClose={() => writer.setJob(null)} />}
    </main>
  );
}
