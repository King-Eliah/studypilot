"use client";

import { useEffect, useMemo, useRef } from "react";
import { createPresence } from "../TeacherOrb";

/** Sage on a page of the board: her eyes follow your pointer. Returns her presence and a ref for where she sits. */
export function useSage() {
  const presence = useMemo(() => createPresence(), []);
  const spot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = spot.current?.getBoundingClientRect();
      if (!r || !r.width) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      presence.look.x = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.45)));
      presence.look.y = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.45)));
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [presence]);
  return { presence, spot };
}
