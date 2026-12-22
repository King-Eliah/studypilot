"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode, MouseEvent } from "react";

/** A link deeper into the board: the page zooms into where you clicked, then the next page arrives closer up. */
export default function ZoomLink({ href, className, children, label, onHover }: { href: string; className?: string; children: ReactNode; label?: string; onHover?: (on: boolean) => void }) {
  const router = useRouter();
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    const main = (e.currentTarget.closest(".world-content") as HTMLElement | null) ?? document.body;
    const r = e.currentTarget.getBoundingClientRect();
    const m = main.getBoundingClientRect();
    main.style.setProperty("--zx", `${r.left + r.width / 2 - m.left}px`);
    main.style.setProperty("--zy", `${r.top + r.height / 2 - m.top}px`);
    main.classList.add("zoom-leave");
    setTimeout(() => router.push(href), 480);
  };
  return (
    <Link href={href} aria-label={label} className={className} onClick={go} onMouseEnter={() => onHover?.(true)} onMouseLeave={() => onHover?.(false)} onFocus={() => onHover?.(true)} onBlur={() => onHover?.(false)}>
      {children}
    </Link>
  );
}
