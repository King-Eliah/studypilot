"use client";

import { useEffect, useState } from "react";

/** Whether a media query matches; null until the browser has answered (so nothing flashes in the wrong layout). */
export function useMedia(query: string): boolean | null {
  const [match, setMatch] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = matchMedia(query);
    const update = () => setMatch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return match;
}
