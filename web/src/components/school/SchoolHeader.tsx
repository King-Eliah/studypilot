"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LEVELS, type Profile } from "@/lesson/store";

/** The top of every page outside the classroom: the name, and who's learning. */
export default function SchoolHeader({ profile, onProfile }: { profile: Profile | null; onProfile: (p: Profile) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const level = LEVELS.find((l) => l.id === profile?.level);
  return (
    <header className="relative z-30 mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-5">
      <Link href="/app" className="font-chalk text-[1.7rem] font-bold tracking-wide text-ink">StudyPilot</Link>
      {profile?.name && (
        <div ref={box} className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex items-center gap-2.5 rounded-full bg-white/70 py-1.5 pl-1.5 pr-4 shadow-[inset_0_0_0_1px_rgba(20,33,28,.12)] hover:bg-white"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#2f4a40] font-bold text-[#f4f7f3]">{profile.name[0]?.toUpperCase()}</span>
            <span className="font-semibold">{profile.name}</span>
            <span className="hidden text-sm text-ink-soft sm:inline">{level?.label}</span>
          </button>
          {open && (
            <div className="absolute right-0 top-full mt-2 w-[300px] rounded-2xl bg-white p-5 shadow-[0_24px_50px_-20px_rgba(20,33,28,.45),0_0_0_1px_rgba(20,33,28,.08)]">
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold">Your name</span>
                <input className="field" value={profile.name} maxLength={40} onChange={(e) => onProfile({ ...profile, name: e.target.value })} />
              </label>
              <p className="mt-4 text-sm font-semibold">Sage teaches you as a</p>
              <div role="radiogroup" aria-label="Sage teaches you as a" className="mt-1.5 grid gap-1.5">
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    role="radio"
                    aria-checked={profile.level === l.id}
                    onClick={() => onProfile({ ...profile, level: l.id })}
                    className={`flex items-baseline justify-between rounded-xl px-3 py-2 text-left ${profile.level === l.id ? "bg-[#2f4a40] text-[#f4f7f3]" : "hover:bg-[#e3ebe5]"}`}
                  >
                    <span className="font-semibold">{l.label}</span>
                    <span className={`text-sm ${profile.level === l.id ? "text-[#f4f7f3]/75" : "text-ink-soft"}`}>{l.ages}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
