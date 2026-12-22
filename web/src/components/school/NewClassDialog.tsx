"use client";

import { useEffect, useRef, useState } from "react";
import type { Level } from "@/lesson/types";

export const SUGGEST: Record<Level, string[]> = {
  child: ["Why is the sky blue?", "How do bees make honey?", "What are dinosaurs?", "How do plants drink?"],
  teen: ["How vaccines work", "Photosynthesis", "Newton's laws of motion", "Why the Roman Empire fell"],
  adult: ["How inflation works", "The basics of machine learning", "How mortgages work", "What causes the seasons"],
};

/** Start a class on anything: Sage writes its first lesson. */
export default function NewClassDialog({ level, onClose, onWrite, onSlides }: { level: Level; onClose: () => void; onWrite: (topic: string) => void; onSlides: () => void }) {
  const [topic, setTopic] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="new-class" className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(20,33,28,.45)] p-4 backdrop-blur-[2px] sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="w-full max-w-[560px] rounded-3xl bg-[#f9fbf8] p-6 text-ink shadow-2xl sm:p-8"
        onSubmit={(e) => { e.preventDefault(); if (topic.trim()) onWrite(topic.trim()); }}
      >
        <h2 id="new-class" className="text-[1.8rem] font-bold leading-tight tracking-[-0.015em]">What do you want to learn?</h2>
        <p className="mt-1 text-ink-soft">Name anything. Sage starts a class for it and writes the first lesson, at your level.</p>
        <input ref={input} className="field mt-5 text-lg" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={300} placeholder="Teach me about…" aria-label="What do you want to learn?" />
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGEST[level].map((s) => (
            <button key={s} type="button" onClick={() => { setTopic(s); input.current?.focus(); }} className="rounded-full bg-white px-3 py-1 text-sm shadow-[inset_0_0_0_1.5px_rgba(20,33,28,.14)] hover:shadow-[inset_0_0_0_1.5px_rgba(20,33,28,.4)]">
              {s}
            </button>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onSlides} className="text-ink-soft underline underline-offset-4 hover:text-ink">Use my slides instead</button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-full px-4 py-3 font-semibold text-ink-soft hover:text-ink">Cancel</button>
            <button type="submit" disabled={!topic.trim()} className="btn-ink">Write the first lesson</button>
          </div>
        </div>
      </form>
    </div>
  );
}
