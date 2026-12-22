import type { Doodle } from "./doodles";
// A lesson is a list of scenes. Each scene has narration with {cue} markers placed before the word
// where the board should act, and a map from cue name to the board actions to run at that moment.
// The board uses a 1600 x 900 coordinate space. Keep the bottom-right corner (x > 1280, y > 600)
// clear: that is where the teacher sits.

export type Ink = "white" | "yellow" | "pink" | "blue" | "green";

export type BoardAction =
  | {
      kind: "write";
      text: string;
      x: number;
      y: number;
      size?: number;
      ink?: Ink;
      font?: "hand" | "title";
      anchor?: "start" | "middle";
    }
  | { kind: "path"; d: string; ink?: Ink; width?: number; opacity?: number; rough?: number; dur?: number }
  /** A picture taped to the board (an uploaded slide). */
  | { kind: "image"; href: string; x: number; y: number; w: number; h: number; tilt?: number };

export type Scene = {
  id: string;
  chapter: string;
  narration: string;
  /** Actions run when the scene starts, before the first word. */
  start?: BoardAction[];
  cues: Record<string, BoardAction[]>;
  /** A drawing Sage turns into while the chapter opens. */
  shape?: Doodle;
};

export type Level = "child" | "teen" | "adult";

export type Lesson = {
  id: string;
  title: string;
  summary?: string;
  level?: Level;
  scenes: Scene[];
  quiz: { q: string; answer: string; keywords: string[] }[];
};

export type Learner = { name: string; subject: string; examDate: string | null };
