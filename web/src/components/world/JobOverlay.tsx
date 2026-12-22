"use client";

import { useEffect, useMemo, useState } from "react";
import TeacherOrb, { createPresence } from "../TeacherOrb";
import type { Job } from "./useLessonWriter";

/** While Sage reads slides or writes a lesson: she stands by, chalk at the ready. */
export default function JobOverlay({ job, onClose }: { job: Job; onClose: () => void }) {
  const presence = useMemo(() => createPresence(), []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    presence.mode = job.step === "error" ? "idle" : job.step === "writing" ? "drawing" : "listening";
    presence.shape = job.step === "reading" ? "book" : job.step === "writing" ? "bulb" : null;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [job.step, presence]);
  const secs = job.step === "writing" ? Math.round((now - job.started) / 1000) : 0;
  return (
    <div role="dialog" aria-modal="true" aria-live="polite" className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,16,14,.9)] px-6 text-chalk backdrop-blur-sm">
      <div className="flex w-full max-w-[860px] flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <div className="aspect-square w-[min(300px,60vw)] shrink-0">
          <TeacherOrb presence={presence} className="h-full w-full" />
        </div>
        <div className="min-w-0">
          {job.step === "reading" && (
            <>
              <p className="font-hand text-xl text-chalk-blue">Reading {job.file}</p>
              <h2 className="font-chalk text-[clamp(2rem,4vw,3rem)] font-bold leading-tight">Page {job.done} of {job.total}</h2>
            </>
          )}
          {job.step === "writing" && (
            <>
              <p className="max-w-[40ch] truncate font-hand text-xl text-chalk-blue">{job.what}</p>
              <h2 className="font-chalk text-[clamp(2rem,4vw,3rem)] font-bold leading-tight">Sage is writing your lesson</h2>
              <p className="mt-2 text-chalk-dim">Planning the board, the words and a quiz. This usually takes under a minute{secs > 4 ? ` (${secs}s so far)` : ""}.</p>
            </>
          )}
          {job.step === "error" && (
            <>
              <p className="font-hand text-xl text-chalk-pink">That didn&apos;t work</p>
              <h2 className="font-chalk text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold leading-tight">{job.message}</h2>
              <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                {job.retry && <button onClick={job.retry} className="btn-chalk">Try again</button>}
                <button onClick={onClose} className="btn-ghost">Close</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
