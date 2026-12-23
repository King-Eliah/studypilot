"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Board, { type BoardHandle } from "./Board";
import TeacherOrb, { createPresence } from "./TeacherOrb";
import { useMedia } from "./world/useMedia";
import { classIdOf, getClass, writeLast } from "@/lesson/classes";
import { howToStudy } from "@/lesson/howToStudy";
import { parseNarration } from "@/lesson/script";
import { listVoices, pickVoice, speakSentence, stopSpeech } from "@/lesson/narrator";
import { dropQueued, loadClip, onVoiceDown, playClip, unlockAudio, voiceStatus } from "@/lesson/sageVoice";
import { layoutLesson, type LessonBlueprint } from "@/lesson/blueprint";
import { topicById, type Topic } from "@/lesson/topics";
import { getLesson, LEVELS, readProfile, writeProfile, type SavedLesson } from "@/lesson/store";
import type { Learner, Lesson, Level } from "@/lesson/types";

type Phase = "setup" | "playing" | "paused" | "quiz" | "done";
const HOME = { x: 1440, y: 753 };
const STORE = "studypilot.learner";

type Source =
  | { kind: "study" }
  | { kind: "topic"; topic: Topic; levels: Record<Level, LessonBlueprint> }
  | { kind: "mine"; saved: SavedLesson }
  | { kind: "missing" };

/** Loads the lesson with this id (Lesson 1, a built-in topic, or one Sage wrote) and plays it. */
export default function LessonStage({ id }: { id: string }) {
  const [source, setSource] = useState<Source | null>(null);
  const [learner, setLearner] = useState<Learner>({ name: "", subject: "", examDate: null });
  const [level, setLevel] = useState<Level>("teen");
  const [back, setBack] = useState<{ href: string; name: string }>({ href: "/app", name: "All classes" });

  useEffect(() => {
    const profile = readProfile();
    if (profile) setLevel(profile.level);
    let alive = true;
    (async () => {
      if (id === "how-to-study") {
        setBack({ href: "/class/start-here", name: "Start here" });
        try {
          const saved = localStorage.getItem(STORE);
          if (saved) setLearner(JSON.parse(saved));
          else if (profile?.name) setLearner((l) => ({ ...l, name: profile.name }));
        } catch {}
        return setSource({ kind: "study" });
      }
      const topic = topicById(id);
      if (topic?.load) {
        void classIdOf(id).then(async (cid) => {
          const c = cid ? await getClass(cid) : undefined;
          if (alive && c) setBack({ href: `/class/${c.id}`, name: c.name });
        });
        const levels = await topic.load();
        if (alive) setSource({ kind: "topic", topic, levels });
        return;
      }
      const saved = id.startsWith("mine-") ? await getLesson(id).catch(() => undefined) : undefined;
      if (!alive) return;
      void classIdOf(id, saved).then(async (cid) => {
        const c = cid ? await getClass(cid) : undefined;
        if (alive && c) setBack({ href: `/class/${c.id}`, name: c.name });
      });
      if (saved) {
        setLevel(saved.level);
        setSource({ kind: "mine", saved });
      } else setSource({ kind: "missing" });
    })();
    return () => { alive = false; };
  }, [id]);

  const lesson = useMemo<Lesson | null>(() => {
    if (!source || source.kind === "missing") return null;
    if (source.kind === "study") return howToStudy(learner);
    if (source.kind === "topic") return layoutLesson(source.levels[level], { id, level });
    return layoutLesson(source.saved.blueprint, { id, level: source.saved.level, images: source.saved.images });
  }, [source, learner, level, id]);

  useEffect(() => {
    if (lesson) document.title = `${lesson.title} · StudyPilot`;
  }, [lesson]);

  if (!lesson) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-room px-4 text-chalk">
        <div className="w-full" style={{ maxWidth: "min(1100px, 94vw)" }}>
          <Board>
            {source?.kind === "missing" && (
              <div className="absolute left-[6%] top-1/2 z-20 w-[56%] -translate-y-1/2">
                <p className="font-hand text-[clamp(1rem,1.8vw,1.5rem)] text-chalk-blue">Hmm.</p>
                <h1 className="font-chalk text-[clamp(2rem,4.4vw,3.8rem)] font-bold leading-tight">This lesson isn&apos;t on this device.</h1>
                <p className="mt-2 max-w-[42ch] text-chalk-dim">Lessons Sage writes for you are kept in this browser. Pick another one, or ask Sage to write it again.</p>
                <Link href="/app" className="btn-chalk mt-5">Go to your classes</Link>
              </div>
            )}
          </Board>
        </div>
      </main>
    );
  }

  const levelPicker = source?.kind === "topic" && (
    <LevelPicker
      value={level}
      onChange={(l) => {
        setLevel(l);
        const p = readProfile();
        writeProfile({ name: p?.name ?? "", level: l });
      }}
    />
  );

  return (
    <Stage
      key={id}
      lesson={lesson}
      back={back}
      eyebrow={source?.kind === "study" ? "Start here" : `For ${LEVELS.find((x) => x.id === lesson.level)?.label.toLowerCase() ?? "you"}s`}
      intro={(start) =>
        source?.kind === "study" ? (
          <SetupCard
            initial={learner}
            onDraft={setLearner}
            onStart={(l) => {
              try { localStorage.setItem(STORE, JSON.stringify(l)); } catch {}
              setLearner(l);
              const p = readProfile();
              if (l.name) writeProfile({ name: l.name, level: p?.level ?? "teen" });
              setTimeout(start, 50);
            }}
          />
        ) : (
          <IntroCard lesson={lesson} onStart={start} picker={levelPicker} source={source?.kind === "mine" ? source.saved : null} />
        )
      }
    />
  );
}

function Stage({ lesson, intro, eyebrow, back }: { lesson: Lesson; intro: (start: () => void) => ReactNode; eyebrow: string; back: { href: string; name: string } }) {
  const presence = useMemo(() => createPresence(), []);
  const board = useRef<BoardHandle>(null);
  const [phase, setPhase] = useState<Phase>("setup");
  const [result, setResult] = useState<{ score: number; of: number } | null>(null);
  const parsed = useMemo(() => lesson.scenes.map((s) => parseNarration(s.narration)), [lesson]);
  const [scene, setScene] = useState(0);
  const [word, setWord] = useState(-1);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [rate, setRate] = useState(lesson.level === "child" ? 0.92 : 1);
  // kids get a slightly slower teacher; follow the age switch on the intro card
  useEffect(() => setRate(lesson.level === "child" ? 0.92 : 1), [lesson.level]);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const [sage, setSage] = useState<{ enabled: boolean; voices: string[]; voice: string }>({ enabled: false, voices: [], voice: "" });
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  useEffect(() => onVoiceDown((reason) => { setVoiceNote(reason); setSage((s) => ({ ...s, enabled: false })); }), []);

  const token = useRef(0);
  const cancelSpeech = useRef<(() => void) | null>(null);
  const fired = useRef<Set<string>>(new Set());
  const sentenceRef = useRef(0);
  const boardBusy = useRef(false);
  const settings = useRef({ muted, rate, voiceId });
  settings.current = { muted, rate, voiceId };

  // load voices
  useEffect(() => {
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
        // Sage waits for her own voice rather than switching to the browser's mid-lesson; after a
        // moment the captions say she's thinking. Only a minute of silence falls back.
        const slow = setTimeout(() => setThinking(true), 1200);
        const timeout = new Promise<null>((r) => setTimeout(() => r(null), 60000));
        Promise.race([loadClip(text, sv.voice, previous, next, true), timeout]).then((clip) => {
          clearTimeout(slow);
          setThinking(false);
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
          // Sage turns into the chapter's drawing for a moment, then back into herself
          const shape = lesson.scenes[i].shape;
          presence.shape = shape ?? null;
          if (shape) setTimeout(() => { if (token.current === t && presence.shape === shape) presence.shape = null; }, 4200);
        }
        // fetch the rest of the lesson ahead of time, starting here
        const sv = sageRef.current;
        if (sv.enabled && i === si) {
          dropQueued();
          for (const q of parsed.slice(i)) q.sentences.forEach((S, s) => void loadClip(S.text, sv.voice, q.sentences[s - 1]?.text, q.sentences[s + 1]?.text));
        }
        if (sv.enabled) {
          p.sentences.forEach((S, s) => void loadClip(S.text, sv.voice, p.sentences[s - 1]?.text, p.sentences[s + 1]?.text));
          const nx = parsed[i + 1]?.sentences;
          if (nx?.length) void loadClip(nx[0].text, sv.voice, undefined, nx[1]?.text);
          if (i === lesson.scenes.length - 1) lesson.quiz.forEach((q) => void loadClip(q.q, sv.voice));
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

  const start = async () => {
    unlockAudio();
    await document.fonts?.ready;
    fired.current.clear();
    playRef.current(0, 0, true);
  };
  // voice the opening while the learner is still on the intro card (and as they type their name)
  useEffect(() => {
    if (phase !== "setup") return;
    const t = setTimeout(() => {
      const sv = sageRef.current;
      if (!sv.enabled) return;
      // the whole lesson, in the order she'll say it (and nothing left over from another lesson)
      dropQueued();
      for (const p of parsed) p.sentences.forEach((S, i) => void loadClip(S.text, sv.voice, p.sentences[i - 1]?.text, p.sentences[i + 1]?.text));
    }, 700);
    return () => clearTimeout(t);
  }, [phase, parsed, sage]);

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

  useEffect(() => {
    if (phase === "playing") writeLast({ id: lesson.id, title: lesson.title, scene, of: lesson.scenes.length, at: Date.now() });
  }, [phase, scene, lesson]);

  const p = parsed[scene];
  const sentence = word >= 0 ? p.sentences[p.words[word].sentence] : p.sentences[0];
  const lessonOn = phase !== "setup";
  const talking = phase === "playing" || phase === "paused";
  // a phone gets its own layout: the board edge to edge while Sage teaches, Sage and her words under it,
  // and the cards (intro, quiz, results) as the page itself rather than squeezed onto a strip of board
  const phone = useMedia("(max-width: 767px), (max-height: 520px)") === true;
  // a phone on its side: the board on the left, Sage and her words beside it
  const sideways = useMedia("(max-height: 520px) and (orientation: landscape)") === true && phone;
  const orb = <TeacherOrb presence={presence} className="h-full w-full" />;
  const panel =
    phase === "setup" ? intro(start)
    : phase === "quiz" ? (
      <Quiz
        lesson={lesson}
        say={say}
        presence={presence}
        onDone={(r) => {
          setResult(r);
          presence.shape = r.score * 2 >= r.of ? "star" : "heart";
          try { localStorage.setItem(`studypilot.result.${lesson.id}`, JSON.stringify({ ...r, at: Date.now() })); } catch {}
          setPhase("done");
        }}
      />
    )
    : phase === "done" ? <Done result={result} onReplay={() => jump(0)} />
    : null;
  const captionWords = captions && talking && sentence
    ? p.words.slice(sentence.firstWord, sentence.lastWord + 1).map((w, i) => {
        const g = sentence.firstWord + i;
        return (
          <span key={g} className="transition-colors duration-150" style={{ color: g <= word ? "var(--chalk)" : "rgba(238,235,225,.32)" }}>
            {w.text}{" "}
          </span>
        );
      })
    : null;
  const thinkingNote = thinking && phase === "playing" && (
    <span className="thinking whitespace-nowrap font-hand text-base text-chalk-yellow/80" role="status">Sage is thinking</span>
  );

  return (
    <main className={`relative flex min-h-[100dvh] flex-col items-center bg-room px-4 text-chalk ${phone ? `lesson-phone ${sideways ? "lesson-sideways" : ""}` : "overflow-hidden pb-6"}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 50% at 30% 0%, rgba(244,214,106,.07), transparent 70%)" }} />

      {/* top bar */}
      <header className="relative z-10 flex w-full items-center justify-between gap-4 py-3 md:py-4" style={{ maxWidth: "var(--stage-w)" }}>
        <Link href={back.href} className="flex items-center gap-1.5 whitespace-nowrap text-chalk-dim transition-colors hover:text-chalk" aria-label={`Leave the classroom, back to ${back.name}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
          <span className="font-semibold">{back.name}</span>
        </Link>
        <div className={`hidden text-center ${phone ? "" : "sm:block"}`}>
          <p className="text-sm text-chalk-dim">{eyebrow}</p>
          <p className="font-semibold leading-tight">{lesson.title}</p>
        </div>
        <div className="flex items-center gap-2">
          <ToggleButton on={!muted} onClick={() => setMuted((m) => !m)} label={muted ? "Sound off" : "Sound on"} />
          <ToggleButton on={captions} onClick={() => setCaptions((c) => !c)} label="Captions" />
        </div>
      </header>

      <div className={sideways && talking ? "flex w-full flex-1 items-start gap-5" : "contents"}>
      <div
        className={`zoom-arrive relative z-10 ${sideways ? "shrink-0" : "w-full"} ${phone && !talking ? "hidden" : ""}`}
        style={sideways ? { width: "min(62vw, calc((100dvh - 128px) * 16 / 9))" } : { maxWidth: phone ? "none" : "var(--stage-w)" }}
      >
        <Board ref={board} presence={presence} home={HOME} rate={rate} onIdle={() => (boardBusy.current = false)}>
          {/* Sage sits in the corner during the lesson, and comes forward to greet you */}
          {!phone && (
            <div
              className="absolute transition-all duration-1000 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={lessonOn ? { right: "2.5%", bottom: "3%", width: "15%", aspectRatio: "1" } : { right: "9%", bottom: "17%", width: "34%", aspectRatio: "1" }}
            >
              {orb}
            </div>
          )}
          {!phone && panel}

          {phase === "paused" && (
            <button onClick={resume} className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 backdrop-blur-[1px]" aria-label="Resume lesson">
              <span className="rounded-full bg-chalk-yellow px-7 py-4 text-lg font-bold text-[#1b1a12] shadow-2xl">Resume</span>
            </button>
          )}
        </Board>
      </div>

      {/* on a phone: Sage under the board, saying the words beside her; or the card you're on */}
      {phone && (
        <section className={`relative z-10 flex w-full flex-1 flex-col pb-4 [&>*]:flex-1 ${sideways && talking ? "pt-0" : "pt-4"}`} aria-live={talking ? "polite" : undefined}>
          {talking ? (
            <div className="flex min-h-full flex-col">
              <p className="font-hand text-[1.1rem] text-chalk-blue">
                {scene + 1} of {lesson.scenes.length}: {lesson.scenes[scene].chapter}
              </p>
              <p className={`mt-2 min-h-[4.2em] leading-snug ${sideways ? "text-[1.15rem]" : "text-[1.45rem]"}`}>{captionWords}{thinkingNote}</p>
              <div className="mx-auto mt-auto aspect-square w-[min(60vw,300px,34dvh)] shrink-0" aria-hidden>{orb}</div>
            </div>
          ) : (
            <div>
              <div className="float-right -mr-3 -mt-2 ml-1 aspect-square w-[min(40vw,44dvh)]" aria-hidden>{orb}</div>
              {panel}
            </div>
          )}
        </section>
      )}
      </div>

      {/* captions */}
      {!phone && (
        <div className="relative z-10 mt-6 flex min-h-[3.6em] w-full items-start justify-center px-2 short:mt-2 short:min-h-0" style={{ maxWidth: "var(--stage-w)" }} aria-live="polite">
          {captionWords && (
            <p className="max-w-[60ch] text-center text-xl leading-snug sm:text-[1.4rem] short:text-base">
              {captionWords}
              {thinkingNote}
            </p>
          )}
        </div>
      )}
      <style>{`.thinking::after{content:"";display:inline-block;width:1.2em;text-align:left;animation:dots 1.2s steps(4) infinite}@keyframes dots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}`}</style>

      {voiceNote && lessonOn && (
        <p className="relative z-10 -mt-2 mb-1 text-sm text-chalk-dim" role="status">{voiceNote} Using this browser&apos;s voice for now.</p>
      )}

      {/* controls */}
      {lessonOn && (
        <nav
          className={`z-20 flex items-center gap-4 ${phone ? "sticky bottom-0 -mx-4 w-[calc(100%+2rem)] bg-[#141c19]/95 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-1px_0_rgba(238,235,225,.08)] backdrop-blur" : "relative mt-3 w-full"}`}
          style={phone ? undefined : { maxWidth: "var(--stage-w)" }}
          aria-label="Lesson controls"
        >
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

      <style>{`:root{--stage-w:min(1280px, 94vw, calc((100vh - 250px) * 16 / 9))}@media (max-height:520px) and (min-width:768px){:root{--stage-w:min(94vw, calc((100vh - 130px) * 16 / 9))}}`}</style>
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
      className="stage-card relative z-20 md:absolute md:left-[6%] md:top-1/2 md:w-[44%] md:min-w-[280px] md:-translate-y-1/2"
    >
      <p className="font-hand text-[clamp(1.1rem,2vw,1.6rem)] text-chalk-blue">Hi, I&apos;m Sage.</p>
      <h1 className="font-chalk text-[clamp(2rem,4.6vw,4rem)] font-bold leading-[1.02] text-chalk">
        Before we start, tell me about you.
      </h1>
      <div className="clear-both mt-5 grid gap-3 md:mt-[4%]">
        <label className="grid gap-1">
          <span className="text-sm text-chalk-dim">Your first name</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ama" autoComplete="given-name" required />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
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
  lesson: Lesson;
  say: (text: string, words: string[], onWord: (i: number) => void) => Promise<void>;
  onDone: (r: { score: number; of: number }) => void;
  presence: ReturnType<typeof createPresence>;
}) {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const [score, setScore] = useState(0);
  const q = lesson.quiz[i];

  useEffect(() => {
    presence.mode = "speaking";
    presence.shape = "question";
    say(q.q, q.q.split(/\s+/), () => {}).then(() => (presence.mode = "listening"));
  }, [i, q, say, presence]);

  const check = () => {
    const a = answer.toLowerCase();
    const hit = q.keywords.some((k) => a.includes(k));
    setChecked(hit);
    presence.shape = hit ? "star" : null;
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
    else onDone({ score: s, of: lesson.quiz.length });
  };

  return (
    <div className="stage-card relative z-20 md:absolute md:left-[6%] md:top-[9%] md:w-[62%]">
      <p className="font-hand text-[clamp(1rem,1.7vw,1.4rem)] text-chalk-blue">From memory: question {i + 1} of {lesson.quiz.length}</p>
      <h2 className="mt-1 font-hand text-[clamp(1.6rem,3.4vw,3rem)] font-bold leading-tight text-chalk">{q.q}</h2>
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={checked !== null}
        placeholder="Type what you remember. Don't scroll back, that's the point."
        rows={3}
        className="clear-both mt-4 w-full resize-none rounded-lg bg-black/25 px-4 py-3 font-hand text-[clamp(1.1rem,1.8vw,1.5rem)] text-chalk placeholder:text-chalk-dim/50 shadow-[inset_0_0_0_1.5px_rgba(238,235,225,.18)] focus:shadow-[inset_0_0_0_2px_rgba(244,214,106,.8)] focus:outline-none"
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

function Done({ result, onReplay }: { result: { score: number; of: number } | null; onReplay: () => void }) {
  return (
    <div className="stage-card relative z-20 md:absolute md:left-[6%] md:top-1/2 md:w-[56%] md:-translate-y-1/2">
      <p className="font-hand text-[clamp(1.1rem,1.8vw,1.5rem)] text-chalk-blue">Lesson complete</p>
      <h2 className="font-chalk text-[clamp(2rem,4.4vw,3.8rem)] font-bold leading-tight">
        You recalled {result?.score ?? 0} of {result?.of ?? 3}.
      </h2>
      <p className="mt-2 max-w-[40ch] font-hand text-[clamp(1.1rem,1.8vw,1.5rem)] text-chalk">
        I&apos;ll bring these questions back tomorrow, then in a few days. That&apos;s spacing, working for you.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={onReplay} className="btn-chalk">Watch again</button>
        <Link href="/app" className="btn-ghost">Back to your classes</Link>
      </div>
    </div>
  );
}

function LevelPicker({ value, onChange }: { value: Level; onChange: (l: Level) => void }) {
  return (
    <div role="radiogroup" aria-label="Teach me as a" className="inline-flex rounded-full bg-black/25 p-1 shadow-[inset_0_0_0_1.5px_rgba(238,235,225,.16)]">
      {LEVELS.map((l) => (
        <button
          key={l.id}
          role="radio"
          aria-checked={value === l.id}
          onClick={() => onChange(l.id)}
          className={`rounded-full px-4 py-1.5 text-[0.95rem] transition-colors ${value === l.id ? "bg-chalk text-[#16201c] font-semibold" : "text-chalk-dim hover:text-chalk"}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

function IntroCard({ lesson, onStart, picker, source }: { lesson: Lesson; onStart: () => void; picker: ReactNode; source: SavedLesson | null }) {
  const words = lesson.scenes.reduce((n, s) => n + s.narration.replace(/\{\w+\}/g, "").split(/\s+/).length, 0);
  const minutes = Math.max(2, Math.round(words / 140 + lesson.scenes.length * 0.15));
  return (
    <div className="stage-card relative z-20 md:absolute md:left-[6%] md:top-1/2 md:w-[50%] md:min-w-[280px] md:-translate-y-1/2">
      <p className="font-hand text-[clamp(1.1rem,2vw,1.6rem)] text-chalk-blue">
        {source ? (source.source.kind === "slides" ? `From your slides: ${source.source.file}` : "Written for you") : "Hi, I'm Sage."}
      </p>
      <h1 className="font-chalk text-[clamp(2rem,4.6vw,4rem)] font-bold leading-[1.02] text-chalk">{lesson.title}</h1>
      {lesson.summary && <p className="mt-3 max-w-[44ch] text-[clamp(1rem,1.4vw,1.15rem)] text-chalk/85">{lesson.summary}</p>}
      {picker && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="text-sm text-chalk-dim">Teach me as a</span>
          {picker}
        </div>
      )}
      <button onClick={onStart} className="btn-chalk mt-6 text-lg">
        <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden><path d="M4 2.5v13l11-6.5z" fill="currentColor" /></svg>
        Start the lesson
      </button>
      <p className="mt-3 text-sm text-chalk-dim">
        About {minutes} minutes, {lesson.scenes.length} chapters. Ends with a {lesson.quiz.length}-question quiz.
      </p>
    </div>
  );
}
