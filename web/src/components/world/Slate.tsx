"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LEVELS, type Profile } from "@/lesson/store";
import ChalkCircle from "./ChalkCircle";

/** The board every page outside a lesson is written on: frame, slate, tray, and the top line. */
export default function Slate({ children, profile, onProfile, arrive }: { children: ReactNode; profile: Profile | null; onProfile?: (p: Profile) => void; arrive?: boolean }) {
  return (
    <main className="world px-[clamp(20px,4vw,64px)] pb-24 pt-6">
      <div className="world-frame" aria-hidden />
      <div className="world-board" aria-hidden />
      <div className="world-tray" aria-hidden>
        <span style={{ left: "12%", width: 46, background: "#eeebe1" }} />
        <span style={{ left: "calc(12% + 54px)", width: 30, background: "#f4d66a" }} />
        <span style={{ left: "calc(12% + 92px)", width: 38, background: "#f4a3c0" }} />
        <span style={{ right: "14%", width: 70, height: 12, top: -9, background: "linear-gradient(#3b3f3a,#22251f)", borderRadius: 3 }} />
      </div>
      <header className="relative z-30 mx-auto flex max-w-[1320px] items-center justify-between gap-4">
        <Link href="/app" className="font-chalk text-[1.6rem] font-bold tracking-wide text-chalk/90 hover:text-chalk">StudyPilot</Link>
        {profile?.name && onProfile && <Who profile={profile} onProfile={onProfile} />}
      </header>
      {/* only what's written on the board zooms; the slate itself stays put */}
      <div className={`world-content ${arrive ? "zoom-arrive" : ""}`}>{children}</div>
    </main>
  );
}

function Who({ profile, onProfile }: { profile: Profile; onProfile: (p: Profile) => void }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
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
  const level = LEVELS.find((l) => l.id === profile.level)!;
  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-expanded={open}
        className="relative px-3 py-1 font-hand text-[1.25rem] text-chalk"
      >
        {profile.name}, <span className="text-chalk-blue">{level.label.toLowerCase()}</span>
        <ChalkCircle show={hover || open} seed={3} />
      </button>
      {open && (
        <div className="chalk-panel absolute right-0 top-full mt-3 w-[290px] p-5">
          <label className="grid gap-1">
            <span className="font-hand text-chalk-dim">Your name</span>
            <input className="chalk-input !text-[1.5rem]" value={profile.name} maxLength={40} onChange={(e) => onProfile({ ...profile, name: e.target.value })} />
          </label>
          <p className="mt-5 font-hand text-chalk-dim">Teach me as a</p>
          <LevelWords value={profile.level} onChange={(l) => onProfile({ ...profile, level: l })} />
        </div>
      )}
    </div>
  );
}

/** Kid, teen, adult as chalk words; the chosen one gets circled. */
export function LevelWords({ value, onChange, big }: { value: Profile["level"] | null; onChange: (l: Profile["level"]) => void; big?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Teach me as a" className={`mt-1 flex flex-wrap ${big ? "gap-x-8 gap-y-3" : "gap-x-4 gap-y-1"}`}>
      {LEVELS.map((l, i) => (
        <button
          key={l.id}
          role="radio"
          aria-checked={value === l.id}
          onClick={() => onChange(l.id)}
          className={`relative px-3 py-1 text-left font-hand ${big ? "text-[clamp(1.6rem,3vw,2.4rem)]" : "text-[1.35rem]"} ${value === l.id ? "text-chalk-yellow" : "text-chalk/80 hover:text-chalk"}`}
        >
          {l.label}
          <span className={`ml-2 align-middle font-sans ${big ? "text-base" : "text-xs"} text-chalk-dim`}>{l.ages}</span>
          <ChalkCircle show={value === l.id} seed={i + 1} color="yellow" />
        </button>
      ))}
    </div>
  );
}
