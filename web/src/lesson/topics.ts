// The built-in lessons on the shelf. Each one is written three times, for kids, teens and adults,
// so the age switch changes the words and the examples, not just the font size.

import type { LessonBlueprint } from "./blueprint";
import type { Level } from "./types";
import type { Doodle } from "./doodles";

export type Topic = {
  id: string;
  title: string;
  /** One line for the shelf card. */
  blurb: string;
  subject: string;
  art: Doodle;
  load?: () => Promise<Record<Level, LessonBlueprint>>;
};

export const TOPICS: Topic[] = [
  {
    id: "how-to-study",
    title: "How to actually study",
    blurb: "The methods research says work, and the ones that only feel like they do.",
    subject: "Start here",
    art: "bulb",
  },
  {
    id: "water-cycle",
    title: "The water cycle",
    blurb: "Why the water in your glass is older than the dinosaurs.",
    subject: "Science",
    art: "drop",
    load: () => import("./library/waterCycle").then((m) => m.default),
  },
  {
    id: "fractions",
    title: "Fractions",
    blurb: "Pizza slices, recipes and price tags: one idea that keeps coming back.",
    subject: "Maths",
    art: "pie",
    load: () => import("./library/fractions").then((m) => m.default),
  },
  {
    id: "heart",
    title: "How your heart works",
    blurb: "Two pumps, one figure of eight, and the sound valves make.",
    subject: "Biology",
    art: "heart",
    load: () => import("./library/heart").then((m) => m.default),
  },
  {
    id: "compound-interest",
    title: "Money that grows",
    blurb: "Compound interest: why starting early beats saving more.",
    subject: "Money",
    art: "growth",
    load: () => import("./library/compoundInterest").then((m) => m.default),
  },
];

export const topicById = (id: string) => TOPICS.find((t) => t.id === id);
