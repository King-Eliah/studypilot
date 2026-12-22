// A lesson is a list of scenes. Each scene has narration with {cue} markers placed before the word
// where the board should act, and a map from cue name to the board actions to run at that moment.
// The board uses a 1600 x 900 coordinate space. Keep the bottom-right corner (x > 1280, y > 600)
// clear: that is where the teacher sits.

export type Ink = "white" | "yellow" | "pink" | "blue";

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
  | { kind: "path"; d: string; ink?: Ink; width?: number; opacity?: number; rough?: number; dur?: number };

export type Scene = {
  id: string;
  chapter: string;
  narration: string;
  /** Actions run when the scene starts, before the first word. */
  start?: BoardAction[];
  cues: Record<string, BoardAction[]>;
};

export type Lesson = {
  id: string;
  title: string;
  scenes: Scene[];
  quiz: { q: string; answer: string; keywords: string[] }[];
};

export type Learner = { name: string; subject: string; examDate: string | null };
