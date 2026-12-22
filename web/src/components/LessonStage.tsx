"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Board, { type BoardHandle } from "./Board";
import TeacherOrb, { createPresence } from "./TeacherOrb";
import { howToStudy } from "@/lesson/howToStudy";
import { parseNarration } from "@/lesson/script";
import { listVoices, pickVoice, speakSentence, stopSpeech } from "@/lesson/narrator";
import { loadClip, onVoiceDown, playClip, unlockAudio, voiceStatus } from "@/lesson/sageVoice";
import type { Learner } from "@/lesson/types";

type Phase = "setup" | "playing" | "paused" | "quiz" | "done";
const HOME = { x: 1440, y: 753 };
const STORE = "studypilot.learner";

export default function LessonStage() {
  const presence = useMemo(() => createPresence(), []);
  const board = useRef<BoardHandle>(null);
  const [phase, setPhase] = useState<Phase>("setup");
  const [learner, setLearner] = useState<Learner>({ name: "", subject: "", examDate: null });
  const lesson = useMemo(() => howToStudy(learner), [learner]);
  const parsed = useMemo(() => lesson.scenes.map((s) => parseNarration(s.narration)), [lesson]);
  const [scene, setScene] = useState(0);
  const [word, setWord] = useState(-1);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const [sage, setSage] = useState<{ enabled: boolean; voices: string[]; voice: string }>({ enabled: false, voices: [], voice: "" });
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  useEffect(() => onVoiceDown((reason) => { setVoiceNote(reason); setSage((s) => ({ ...s, enabled: false })); }), []);

  const token = useRef(0);
  const cancelSpeech = useRef<(() => void) | null>(null);
  const fired = useRef<Set<string>>(new Set());
  const sentenceRef = useRef(0);
  const boardBusy = useRef(false);
  const settings = useRef({ muted, rate, voiceId });
  settings.current = { muted, rate, voiceId };

  // restore the learner and load voices
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved) setLearner(JSON.parse(saved));
    } catch {}
    const load = () => setVoices(listVoices());
    load();
    voiceStatus().then((s) => {
      let voice = s.voice;
      try { voice = localStorage.getItem("studypilot.voice") || voice; } catch {}
      setSage({ ...s, voice: s.voices.includes(voice) ? voice : s.voice });
    });
    window.speechSynthesis?.addEventListener?.("voiceschanged", load);
    return () => {
      window.speechSynthesis?.removeEventListener?.("voiceschanged", load);
      stopSpeech();
    };
  }, []);

  const voice = useMemo(() => pickVoice(voices, voiceId), [voices, voiceId]);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;

  const sageRef = useRef(sage);
  sageRef.current = sage;

  const say = useCallback(
    (text: string, words: string[], onWord: (i: number) => void, previous?: string, next?: string) =>
      new Promise<void>((res) => {
        const browserVoice = () => {
          cancelSpeech.current = speakSentence({
            text,
            words,
            voice: voiceRef.current,
            rate: settings.current.rate,
            muted: settings.current.muted,
            onWord: (i) => {
              presence.speak = Math.min(1, presence.speak + 0.75);
              onWord(i);
            },
            onEnd: () => res(),
          });
        };
        const sv = sageRef.current;
        if (!sv.enabled) return browserVoice();
        let aborted = false;
        cancelSpeech.current = () => { aborted = true; };
        presence.mode = "listening";
        const timeout = new Promise<null>((r) => setTimeout(() => r(null), 15000));
        Promise.race([loadClip(text, sv.voice, previous, next), timeout]).then((clip) => {
          if (aborted) return;
          presence.mode = "speaking";
          if (!clip) return browserVoice();
          cancelSpeech.current = playClip(clip, {
            words,
            rate: settings.current.rate,
            muted: settings.current.muted,
            onWord: (i) => {
              presence.speak = Math.min(1, presence.speak + 0.3);
              onWord(i);
            },
            onLevel: (l) => { presence.speak = Math.max(presence.speak, l); },
            onEnd: () => res(),
            onFail: browserVoice,
          });
        });
      }),
    [presence],
  );

  const waitBoard = (t: number) =>
    new Promise<void>((res) => {
      const start = performance.now();
      const tick = () => {
        if (token.current !== t) return res();
        if (!boardBusy.current || performance.now() - start > 7000) return res();
        setTimeout(tick, 100);
      };
      tick();
    });

  const fire = useCallback(
    (si: number, upTo: number) => {
      const sc = lesson.scenes[si];
      for (const c of parsed[si].cueAt) {
        const id = `${si}:${c.name}`;
        if (c.word <= upTo && !fired.current.has(id)) {
          fired.current.add(id);
          const actions = sc.cues[c.name];
          if (actions?.length) {
            boardBusy.current = true;
            board.current?.run(actions);
          }
        }
      }
    },
    [lesson, parsed],
  );

  const playFrom = useCallback(
    async (si: number, fromSentence: number, fresh: boolean) => {
      const t = ++token.current;
      setPhase("playing");
      for (let i = si; i < lesson.scenes.length; i++) {
        if (token.current !== t) return;
        setScene(i);
        const p = parsed[i];
        const startS = i === si ? fromSentence : 0;
        if (fresh || i !== si) {
          setWord(-1);
          await board.current?.clear(i !== si || fresh);
          if (token.current !== t) return;
          const start = lesson.scenes[i].start;
          if (start?.length) { boardBusy.current = true; board.current?.run(start); }
        }
        // fetch this scene's clips (and the next scene's first) ahead of time
        const sv = sageRef.current;
        if (sv.enabled) {
          p.sentences.forEach((S, s) => void loadClip(S.text, sv.voice, p.sentences[s - 1]?.text, p.sentences[s + 1]?.text));
          const nx = parsed[i + 1]?.sentences;
          if (nx?.length) void loadClip(nx[0].text, sv.voice, undefined, nx[1]?.text);
        }
        for (let s = startS; s < p.sentences.length; s++) {
          if (token.current !== t) return;
          sentenceRef.current = s;
          const S = p.sentences[s];
          const ws = p.words.slice(S.firstWord, S.lastWord + 1).map((w) => w.text);
          presence.mode = "speaking";
          fire(i, S.firstWord);
          await say(
            S.text,
            ws,
            (k) => {
              if (token.current !== t) return;
              const g = S.firstWord + k;
              setWord(g);
              fire(i, g);
            },
            p.sentences[s - 1]?.text,
            p.sentences[s + 1]?.text,
          );
        }
        if (token.current !== t) return;
        fire(i, p.words.length);
        presence.mode = "idle";
        await waitBoard(t);
        await new Promise((r) => setTimeout(r, 900));
      }
      if (token.current !== t) return;
      presence.mode = "idle";
      setPhase("quiz");
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson, parsed, fire, say, presence],
  );

  const start = async (l: Learner) => {
    unlockAudio();
    try { localStorage.setItem(STORE, JSON.stringify(l)); } catch {}
    setLearner(l);
    await document.fonts?.ready;
    fired.current.clear();
    // let the lesson re-derive from the new learner before playing
    setTimeout(() => playRef.current(0, 0, true), 50);
  };
  // voice the personal sentences (name, subject, exam date) while the student is still typing
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prepare = useCallback((draft: Learner) => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      const sv = sageRef.current;
      if (!sv.enabled || !draft.name.trim()) return;
      const p0 = parseNarration(howToStudy(draft).scenes[0].narration);
      p0.sentences.forEach((S, i) => void loadClip(S.text, sv.voice, p0.sentences[i - 1]?.text, p0.sentences[i + 1]?.text));
    }, 700);
  }, []);

  const playRef = useRef(playFrom);
  playRef.current = playFrom;

  const pause = useCallback(() => {
    token.current++;
    cancelSpeech.current?.();
    stopSpeech();
    board.current?.pause();
    presence.mode = "idle";
    setPhase("paused");
  }, [presence]);

  const resume = useCallback(() => {
    unlockAudio();
    board.current?.resume();
    playFrom(scene, sentenceRef.current, false);
  }, [playFrom, scene]);

  const jump = useCallback(
    (i: number) => {
      unlockAudio();
      token.current++;
      cancelSpeech.current?.();
      stopSpeech();
      board.current?.resume();
      fired.current = new Set([...fired.current].filter((id) => Number(id.split(":")[0]) < i));
      boardBusy.current = false;
      playFrom(i, 0, true);
    },
    [playFrom],
  );

  // space bar plays and pauses
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.code !== "Space" || tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "SELECT") return;
      e.preventDefault();
      if (phase === "playing") pause();
      else if (phase === "paused") resume();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pause, resume]);

  const p = parsed[scene];
  const sentence = word >= 0 ? p.sentences[p.words[word].sentence] : p.sentences[0];
  const lessonOn = phase !== "setup";

  return (
    <main className="relative flex min-h-screen flex-col items-center overflow-hidden px-4 pb-6">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 50% at 30% 0%, rgba(244,214,106,.07), transparent 70%)" }} />

      {/* top bar */}
      <header className="relative z-10 flex w-full items-center justify-between gap-4 py-4" style={{ maxWidth: "var(--stage-w)" }}>
        <Link href="/" className="font-chalk text-2xl font-bold tracking-wide text-chalk">StudyPilot</Link>
        <div className="hidden text-center sm:block">
          <p className="text-sm text-chalk-dim">Lesson 1</p>
          <p className="font-semibold leading-tight">{lesson.title}</p>
        </div>
        <div className="flex items-center gap-2">
          <ToggleButton on={!muted} onClick={() => setMuted((m) => !m)} label={muted ? "Sound off" : "Sound on"} />
          <ToggleButton on={captions} onClick={() => setCaptions((c) => !c)} label="Captions" />
        </div>
      </header>

      <div className="relative z-10 w-full" style={{ maxWidth: "var(--stage-w)" }}>
        <Board ref={board} presence={presence} home={HOME} rate={rate} onIdle={() => (boardBusy.current = false)}>
          {/* the teacher sits in the corner during the lesson, and steps forward to greet you */}
          <div
            className="absolute transition-all duration-1000 ease-[cubic-bezier(.2,.8,.2,1)]"
            style={
              lessonOn
                ? { right: "2.5%", bottom: "3%", width: "15%", aspectRatio: "1" }
                : { right: "9%", bottom: "17%", width: "34%", aspectRatio: "1" }
            }
          >
            <TeacherOrb presence={presence} className="h-full w-full" />
          </div>

          {phase === "setup" && <SetupCard initial={learner} onStart={start} onDraft={prepare} />}
          {phase === "quiz" && <Quiz lesson={lesson} say={say} onDone={() => setPhase("done")} presence={presence} />}
          {phase === "done" && <Done onReplay={() => jump(0)} />}

          {phase === "paused" && (
            <button onClick={resume} className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 backdrop-blur-[1px]" aria-label="Resume lesson">
              <span className="rounded-full bg-chalk-yellow px-7 py-4 text-lg font-bold text-[#1b1a12] shadow-2xl">Resume</span>
            </button>
          )}
        </Board>
      </div>

      {/* captions */}
      <div className="relative z-10 mt-6 flex min-h-[3.6em] w-full items-start justify-center px-2" style={{ maxWidth: "var(--stage-w)" }} aria-live="polite">
        {captions && (phase === "playing" || phase === "paused") && sentence && (
          <p className="max-w-[60ch] text-center text-xl leading-snug sm:text-[1.4rem]">
            {p.words.slice(sentence.firstWord, sentence.lastWord + 1).map((w, i) => {
              const g = sentence.firstWord + i;
              return (
                <span key={g} className="transition-colors duration-150" style={{ color: g <= word ? "var(--chalk)" : "rgba(238,235,225,.32)" }}>
                  {w.text}{" "}
                </span>
              );
            })}
          </p>
        )}
      </div>

      {voiceNote && lessonOn && (
        <p className="relative z-10 -mt-2 mb-1 text-sm text-chalk-dim" role="status">{voiceNote} Using this browser&apos;s voice for now.</p>
      )}

      {/* controls */}
      {lessonOn && (
        <nav className="relative z-10 mt-3 flex w-full items-center gap-4" style={{ maxWidth: "var(--stage-w)" }} aria-label="Lesson controls">
          <button
            onClick={() => (phase === "playing" ? pause() : phase === "paused" ? resume() : jump(0))}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-chalk text-[#16201c] shadow-lg"
            aria-label={phase === "playing" ? "Pause" : "Play"}
          >
            {phase === "playing" ? (
              <svg width="18" height="18" viewBox="0 0 18 18"><rect x="3" y="2" width="4" height="14" rx="1.5" fill="currentColor" /><rect x="11" y="2" width="4" height="14" rx="1.5" fill="currentColor" /></svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 18 18"><path d="M4 2.5v13l11-6.5z" fill="currentColor" /></svg>
            )}
          </button>
          <ol className="flex flex-1 gap-1.5">
            {lesson.scenes.map((s, i) => {
              const state = phase === "quiz" || phase === "done" || i < scene ? "done" : i === scene ? "now" : "next";
              const prog = state === "done" ? 1 : state === "now" ? Math.max(0.04, (word + 1) / Math.max(1, parsed[i].words.length)) : 0;
              return (
                <li key={s.id} className="min-w-0 flex-1">
                  <button onClick={() => jump(i)} className="group w-full text-left" aria-current={state === "now" ? "step" : undefined}>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-white/12">
                      <span className="block h-full rounded-full bg-chalk-yellow transition-[width] duration-300" style={{ width: `${prog * 100}%` }} />
                    </span>
                    <span className={`mt-1.5 hidden truncate text-[0.8rem] md:block ${state === "now" ? "text-chalk" : "text-chalk-dim group-hover:text-chalk"}`}>{s.chapter}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <label className="hidden items-center gap-2 text-sm text-chalk-dim lg:flex">
            Speed
            <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className="rounded-md bg-white/8 px-2 py-1 text-chalk">
              <option value={0.85}>Slower</option>
              <option value={1}>Normal</option>
              <option value={1.15}>Faster</option>
            </select>
          </label>
          {sage.enabled ? (
            <label className="hidden items-center gap-2 text-sm text-chalk-dim lg:flex">
              Voice
              <select
                value={sage.voice}
                onChange={(e) => {
                  const v = e.target.value;
                  setSage((s) => ({ ...s, voice: v }));
                  try { localStorage.setItem("studypilot.voice", v); } catch {}
                }}
                className="rounded-md bg-white/8 px-2 py-1 capitalize text-chalk"
              >
                {sage.voices.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>
          ) : voices.length > 1 && (
            <label className="hidden items-center gap-2 text-sm text-chalk-dim xl:flex">
              Voice
              <select value={voice?.voiceURI ?? ""} onChange={(e) => setVoiceId(e.target.value)} className="max-w-44 rounded-md bg-white/8 px-2 py-1 text-chalk">
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>{v.name.replace(/^Microsoft |^Google /, "").replace(/ Online \(Natural\)/, "")}</option>
                ))}
              </select>
            </label>
          )}
        </nav>
      )}

      <style>{`:root{--stage-w:min(1280px, 94vw, calc((100vh - 250px) * 16 / 9))}`}</style>
    </main>
  );
}

function ToggleButton({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${on ? "bg-white/10 text-chalk" : "text-chalk-dim shadow-[inset_0_0_0_1px_rgba(238,235,225,.25)]"}`}
    >
      {label}
    </button>
  );
}

function SetupCard({ initial, onStart, onDraft }: { initial: Learner; onStart: (l: Learner) => void; onDraft: (l: Learner) => void }) {
  const [name, setName] = useState(initial.name);
  const [subject, setSubject] = useState(initial.subject);
  const [exam, setExam] = useState(initial.examDate ?? "");
  useEffect(() => onDraft({ name, subject, examDate: exam || null }), [name, subject, exam, onDraft]);
  useEffect(() => {
    setName(initial.name);
    setSubject(initial.subject);
    setExam(initial.examDate ?? "");
  }, [initial]);
  const field = "w-full rounded-lg border-0 bg-black/25 px-4 py-3 text-lg text-chalk placeholder:text-chalk-dim/60 shadow-[inset_0_0_0_1.5px_rgba(238,235,225,.18)] focus:shadow-[inset_0_0_0_2px_rgba(244,214,106,.8)] focus:outline-none";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onStart({ name, subject, examDate: exam || null });
      }}
      className="absolute left-[6%] top-1/2 z-20 w-[44%] min-w-[280px] -translate-y-1/2"
    >
      <p className="font-hand text-[clamp(1.1rem,2vw,1.6rem)] text-chalk-blue">Hi, I&apos;m Sage.</p>
      <h1 className="font-chalk text-[clamp(2rem,4.6vw,4rem)] font-bold leading-[1.02] text-chalk">
        Before we start, tell me about you.
      </h1>
      <div className="mt-[4%] grid gap-3">
        <label className="grid gap-1">
          <span className="text-sm text-chalk-dim">Your first name</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ama" autoComplete="given-name" required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1">
            <span className="text-sm text-chalk-dim">Subject you&apos;re studying</span>
            <input className={field} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Biology" />
          </label>
          <label className="grid gap-1">
            <span className="text-sm text-chalk-dim">Exam date (optional)</span>
            <input className={field} type="date" value={exam} onChange={(e) => setExam(e.target.value)} />
          </label>
        </div>
      </div>
      <button type="submit" className="btn-chalk mt-5 text-lg">
        <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden><path d="M4 2.5v13l11-6.5z" fill="currentColor" /></svg>
        Start the lesson
      </button>
      <p className="mt-3 text-sm text-chalk-dim">About 4 minutes, with sound. Ends with a 3-question quiz.</p>
    </form>
  );
}

function Quiz({
  lesson,
  say,
  onDone,
  presence,
}: {
  lesson: ReturnType<typeof howToStudy>;
  say: (text: string, words: string[], onWord: (i: number) => void) => Promise<void>;
  onDone: () => void;
  presence: ReturnType<typeof createPresence>;
}) {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const [score, setScore] = useState(0);
  const q = lesson.quiz[i];

  useEffect(() => {
    presence.mode = "speaking";
    say(q.q, q.q.split(/\s+/), () => {}).then(() => (presence.mode = "listening"));
  }, [i, q, say, presence]);

  const check = () => {
    const a = answer.toLowerCase();
    const hit = q.keywords.some((k) => a.includes(k));
    setChecked(hit);
    const line = hit ? "Yes, that's it." : "Good try. Here's the full answer.";
    presence.mode = "speaking";
    say(line, line.split(/\s+/), () => {}).then(() => (presence.mode = "idle"));
  };
  const nextQ = (knew: boolean) => {
    const s = score + (knew ? 1 : 0);
    setScore(s);
    setAnswer("");
    setChecked(null);
    if (i + 1 < lesson.quiz.length) setI(i + 1);
    else {
      try { localStorage.setItem("studypilot.lesson1", JSON.stringify({ score: s, of: lesson.quiz.length, at: Date.now() })); } catch {}
      onDone();
    }
  };

  return (
    <div className="absolute left-[6%] top-[9%] z-20 w-[62%]">
      <p className="font-hand text-[clamp(1rem,1.7vw,1.4rem)] text-chalk-blue">From memory: question {i + 1} of {lesson.quiz.length}</p>
      <h2 className="mt-1 font-hand text-[clamp(1.6rem,3.4vw,3rem)] font-bold leading-tight text-chalk">{q.q}</h2>
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={checked !== null}
        placeholder="Type what you remember. Don't scroll back, that's the point."
        rows={3}
        className="mt-4 w-full resize-none rounded-lg bg-black/25 px-4 py-3 font-hand text-[clamp(1.1rem,1.8vw,1.5rem)] text-chalk placeholder:text-chalk-dim/50 shadow-[inset_0_0_0_1.5px_rgba(238,235,225,.18)] focus:shadow-[inset_0_0_0_2px_rgba(244,214,106,.8)] focus:outline-none"
        autoFocus
      />
      {checked === null ? (
        <button onClick={check} disabled={!answer.trim()} className="btn-chalk mt-3 disabled:opacity-40">Check my answer</button>
      ) : (
        <div className="mt-3">
          <p className={`font-hand text-[clamp(1.1rem,1.8vw,1.5rem)] ${checked ? "text-chalk-yellow" : "text-chalk-pink"}`}>{checked ? "Yes, that's it." : "Good try. Here's the full answer:"}</p>
          <p className="font-hand text-[clamp(1.05rem,1.7vw,1.4rem)] text-chalk">{q.answer}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => nextQ(true)} className="btn-chalk">I remembered it</button>
            <button onClick={() => nextQ(false)} className="btn-ghost">Not yet</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Done({ onReplay }: { onReplay: () => void }) {
  const [r, setR] = useState<{ score: number; of: number } | null>(null);
  useEffect(() => {
    try { setR(JSON.parse(localStorage.getItem("studypilot.lesson1") ?? "null")); } catch {}
  }, []);
  return (
    <div className="absolute left-[6%] top-1/2 z-20 w-[56%] -translate-y-1/2">
      <p className="font-hand text-[clamp(1rem,1.8vw,1.5rem)] text-chalk-blue">Lesson complete</p>
      <h2 className="font-chalk text-[clamp(2rem,4.4vw,3.8rem)] font-bold leading-tight">
        You recalled {r?.score ?? 0} of {r?.of ?? 3}.
      </h2>
      <p className="mt-2 max-w-[40ch] font-hand text-[clamp(1.1rem,1.8vw,1.5rem)] text-chalk">
        I&apos;ll bring these questions back tomorrow, then in a few days. That&apos;s spacing, working for you.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={onReplay} className="btn-chalk">Watch again</button>
        <Link href="/" className="btn-ghost">Back to home</Link>
      </div>
    </div>
  );
}
