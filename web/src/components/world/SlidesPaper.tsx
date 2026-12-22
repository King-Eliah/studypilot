"use client";

import { useRef, useState } from "react";
import { MAX_PAGES, type ParsedDeck } from "@/lesson/slides";

/** Uploading slides: a sheet of lined paper taped to the corridor wall. */
export default function SlidesPaper({
  deck,
  onFiles,
  onClear,
  onTeach,
  classes,
}: {
  deck: ParsedDeck | null;
  onFiles: (f: FileList | null) => void;
  onClear: () => void;
  onTeach: (focus: string, classId: string) => void;
  /** Classes the lesson can go into; "new" makes one named after the file. */
  classes: { id: string; name: string }[];
}) {
  const [over, setOver] = useState(false);
  const [focus, setFocus] = useState("");
  const [into, setInto] = useState("new");
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="relative rotate-[0.5deg]">
      <span aria-hidden className="absolute -top-3 left-8 z-10 h-7 w-24 -rotate-6 bg-[rgba(240,232,200,.75)] shadow-sm" />
      <span aria-hidden className="absolute -top-3 right-8 z-10 h-7 w-24 rotate-[8deg] bg-[rgba(240,232,200,.75)] shadow-sm" />
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}
        className="relative rounded-[4px] bg-[#fbfaf4] p-6 text-[#1f2a26] shadow-[0_24px_40px_-24px_rgba(20,33,28,.55),0_0_0_1px_rgba(20,33,28,.06)]"
        style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, rgba(80,120,160,.16) 31px 32px)", backgroundPosition: "0 18px" }}
      >
        <h2 id="slides" className="font-hand text-[2rem] font-bold leading-tight">Learn from your slides</h2>
        <p className="mt-1 max-w-[46ch] text-[0.98rem] leading-snug text-[#3b4843]">
          Got a lecture deck or class notes? Drop them here. Sage turns them into a lesson at your level, then quizzes you.
        </p>

        {!deck ? (
          <button
            type="button"
            onClick={() => file.current?.click()}
            className={`mt-5 flex w-full flex-col items-center gap-2 rounded-lg border-[2.5px] border-dashed px-4 py-8 text-center transition-colors ${over ? "border-[#1f6f5c] bg-[#1f6f5c]/8" : "border-[#1f2a26]/30 hover:border-[#1f2a26]/60"}`}
          >
            <svg width="40" height="40" viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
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
              <input className="field py-2" value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={200} placeholder="e.g. I don't get the part about enzymes" />
            </label>
            {classes.length > 0 && (
              <label className="mt-3 grid gap-1">
                <span className="text-sm font-semibold">Put the lesson in</span>
                <select className="field py-2" value={into} onChange={(e) => setInto(e.target.value)}>
                  <option value="new">A new class: {deck.file.replace(/\.[^.]+$/, "")}</option>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
            <button onClick={() => onTeach(focus.trim(), into)} className="btn-ink mt-4">Teach me these slides</button>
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
