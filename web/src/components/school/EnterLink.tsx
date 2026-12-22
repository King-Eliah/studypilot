"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

/** A link into the classroom: the room's darkness opens out of the door before the page changes. */
export default function EnterLink({ href, className, children, label }: { href: string; className?: string; children: ReactNode; label?: string }) {
  const router = useRouter();
  const [going, setGoing] = useState(false);
  return (
    <>
      <Link
        href={href}
        aria-label={label}
        className={className}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          e.preventDefault();
          setGoing(true);
          setTimeout(() => router.push(href), 420);
        }}
      >
        {children}
      </Link>
      {going && <div className="entering" aria-hidden />}
    </>
  );
}
