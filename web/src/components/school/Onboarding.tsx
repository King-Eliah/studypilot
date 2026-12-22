"use client";

import { useMemo, useState } from "react";
import Teacher from "../Teacher";
import { createPresence } from "../TeacherOrb";
import { LEVELS, type Profile } from "@/lesson/store";
import type { Level } from "@/lesson/types";

/** First visit: Sage says hello and asks two things. */
export default function Onboarding({ onDone }: { onDone: (p: Profile) => void }) {
  const presence = useMemo(() => createPresence(), []);
  const [name, setName] = useState("");
  const [level, setLevel] = useState<Level | null>(null);
  return (
    <section className="mx-auto grid max-w-[980px] items-center gap-6 px-5 pb-16 pt-4 md:grid-cols-[minmax(0,380px)_1fr] md:gap-12">
      <div className="mx-auto h-[min(440px,52vh)] md:mx-0" style={{ aspectRatio: "320 / 440" }}>
        <Teacher presence={presence} greet className="h-full w-full" style={{ filter: "drop-shadow(0 16px 18px rgba(20,33,28,.22))" }} />
      </div>
      <form
        className="max-w-[460px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && level) onDone({ name: name.trim(), level });
        }}
      >
        <p className="font-hand text-[1.6rem] text-ink-soft">Hi! I&apos;m Sage, your teacher.</p>
        <h1 className="mt-1 text-[clamp(2.2rem,4.6vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.02em]">What should I call you?</h1>
        <input
          className="field mt-6 text-lg"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={() => (presence.mode = "listening")}
          onBlur={() => (presence.mode = "idle")}
          maxLength={40}
          autoComplete="given-name"
          placeholder="Your first name"
          aria-label="Your first name"
          autoFocus
        />
        <p className="mt-7 font-semibold">How old are you?</p>
        <p className="text-sm text-ink-soft">So I can pick the right words and examples. You can change it later.</p>
        <div role="radiogroup" aria-label="How old are you?" className="mt-3 grid grid-cols-3 gap-2">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={level === l.id}
              onClick={() => setLevel(l.id)}
              className={`rounded-2xl px-3 py-3 text-center transition-colors ${level === l.id ? "bg-[#2f4a40] text-[#f4f7f3]" : "bg-white shadow-[inset_0_0_0_1.5px_rgba(20,33,28,.14)] hover:shadow-[inset_0_0_0_1.5px_rgba(20,33,28,.4)]"}`}
            >
              <span className="block font-bold">{l.label}</span>
              <span className={`block text-sm ${level === l.id ? "text-[#f4f7f3]/75" : "text-ink-soft"}`}>{l.ages}</span>
            </button>
          ))}
        </div>
        <button type="submit" disabled={!name.trim() || !level} className="btn-ink mt-8 px-7">Let&apos;s go</button>
      </form>
    </section>
  );
}
