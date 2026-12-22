"use client";

import type { ReactNode } from "react";
import ChalkArt from "./ChalkArt";
import type { Doodle } from "@/lesson/doodles";

/** A classroom door: its colour, a window onto the board inside, and a name plate. */
export function DoorFace({ name, color, art, children }: { name: string; color: string; art?: Doodle; children?: ReactNode }) {
  return (
    <div className="door-frame">
      <div className="door-inside" aria-hidden />
      <div className="door-panel" style={{ ["--door" as string]: color }}>
        <div className="door-window">{art ? <ChalkArt name={art} className="h-[84%] w-[84%]" /> : children}</div>
        <div className="door-plate">{name}</div>
        <div className="door-panel-lower" />
        <div className="door-handle" />
      </div>
    </div>
  );
}
