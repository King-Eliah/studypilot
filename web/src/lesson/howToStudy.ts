import type { Learner, Lesson } from "./types";

/** Days from today until the exam, or null if no date was given. */
export function daysUntil(examDate: string | null): number | null {
  if (!examDate) return null;
  const ms = new Date(examDate + "T09:00:00").getTime() - Date.now();
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

// Script written by hand from docs/01-research.md (Dunlosky 2013, Roediger & Karpicke 2006,
// Cepeda 2006, Rohrer & Taylor 2007, Bjork). Keep every claim traceable to that page.
export function howToStudy(learner: Learner): Lesson {
  const name = learner.name.trim() || "there";
  const subject = learner.subject.trim();
  const anySubject = subject ? `any ${subject}` : "anything";
  const days = daysUntil(learner.examDate);

  const intro = days
    ? `Hi ${name}. I'm Sage, and I'll be your study teacher. {title}Before we learn ${anySubject}, I want to show you how learning actually works. {count}You have ${days} ${days === 1 ? "day" : "days"} until your exam. {circle}Let's make every one of them count.`
    : `Hi ${name}. I'm Sage, and I'll be your study teacher. {title}Before we learn ${anySubject}, I want to show you how learning actually works. {count}Most students were never taught this. {circle}Let's fix that in four minutes.`;

  return {
    id: "how-to-study",
    title: "How to actually study",
    scenes: [
      {
        id: "hello",
        shape: "bulb",
        chapter: "Hello",
        narration: intro,
        cues: {
          title: [
            { kind: "write", text: "How to actually study", x: 130, y: 175, size: 96, font: "title" },
            { kind: "path", d: "M 132 212 C 400 222, 700 206, 980 216", ink: "yellow", width: 6 },
          ],
          count: days
            ? [
                { kind: "write", text: String(days), x: 300, y: 520, size: 260, ink: "yellow", font: "title", anchor: "middle" },
                { kind: "write", text: days === 1 ? "day until your exam" : "days until your exam", x: 520, y: 470, size: 64 },
              ]
            : [{ kind: "write", text: "Nobody taught us how to learn.", x: 140, y: 440, size: 72, ink: "yellow" }],
          circle: days
            ? [
                { kind: "path", d: "M 300 330 C 470 320, 500 520, 310 560 C 120 590, 90 360, 290 325 C 330 318, 350 330, 360 340", ink: "pink", width: 6 },
                { kind: "write", text: "Let's make every one count.", x: 520, y: 560, size: 56, ink: "pink" },
              ]
            : [{ kind: "write", text: "Let's fix that, in four minutes.", x: 140, y: 560, size: 60, ink: "pink" }],
        },
      },
      {
        id: "forgetting",
        shape: "question",
        chapter: "Your brain forgets",
        narration:
          "Here's something nobody tells you. {axes}Imagine this is how much you remember, {curve}and this is what happens after a lesson. {drop}Within a few days, most of it is gone. {name}Scientists call this the forgetting curve. {q}So the real question isn't how to learn something once. It's how to make it stay.",
        cues: {
          axes: [
            { kind: "path", d: "M 200 200 L 200 720 L 1110 720", width: 5, rough: 0.6 },
            { kind: "write", text: "how much you remember", x: 215, y: 185, size: 40, ink: "blue" },
            { kind: "write", text: "days", x: 1050, y: 775, size: 44, ink: "blue" },
          ],
          curve: [{ kind: "path", d: "M 210 230 C 300 530, 420 630, 1090 680", ink: "yellow", width: 8, dur: 2.2 }],
          drop: [
            { kind: "write", text: "most of it is gone", x: 610, y: 420, size: 54, ink: "pink" },
            { kind: "path", d: "M 600 440 Q 500 470 430 575 M 430 575 L 433 528 M 430 575 L 474 556", ink: "pink", width: 5 },
          ],
          name: [{ kind: "write", text: "The forgetting curve", x: 620, y: 300, size: 76, font: "title" }],
          q: [
            { kind: "write", text: "How do we", x: 1170, y: 470, size: 56, ink: "blue" },
            { kind: "write", text: "make it stay?", x: 1170, y: 540, size: 56, ink: "blue" },
          ],
        },
      },
      {
        id: "trap",
        shape: "magnifier",
        chapter: "The trap",
        narration:
          "{list}Most students study by rereading their notes and highlighting them. {bars}It feels like learning, because the page looks familiar. {week}But when researchers tested students a week later, {gap}rereading had barely helped. {illusion}This feeling is called the illusion of fluency. {cross}Familiar is not the same as remembered.",
        cues: {
          list: [
            { kind: "write", text: "rereading", x: 140, y: 230, size: 68 },
            { kind: "path", d: "M 136 312 L 500 308", ink: "yellow", width: 34, opacity: 0.3, rough: 0.3 },
            { kind: "write", text: "highlighting", x: 140, y: 325, size: 68 },
          ],
          bars: [
            { kind: "path", d: "M 700 720 L 1250 722", width: 5 },
            { kind: "path", d: "M 770 720 L 770 300 L 900 300 L 900 720", width: 6 },
            { kind: "write", text: "feels known", x: 835, y: 275, size: 44, anchor: "middle" },
          ],
          week: [{ kind: "write", text: "tested one week later", x: 975, y: 790, size: 42, ink: "blue", anchor: "middle" }],
          gap: [
            { kind: "path", d: "M 1050 720 L 1050 610 L 1180 610 L 1180 720", ink: "pink", width: 6 },
            { kind: "write", text: "remembered", x: 1115, y: 585, size: 44, ink: "pink", anchor: "middle" },
          ],
          illusion: [
            { kind: "write", text: "the illusion of fluency", x: 140, y: 520, size: 64, ink: "yellow", font: "title" },
            { kind: "path", d: "M 905 400 C 980 410, 1020 470, 1060 560 M 1060 560 L 1030 530 M 1060 560 L 1068 518", ink: "yellow", width: 5 },
          ],
          cross: [
            { kind: "path", d: "M 128 212 L 436 220", ink: "pink", width: 7, dur: 0.45 },
            { kind: "path", d: "M 128 306 L 510 300", ink: "pink", width: 7, dur: 0.45 },
            { kind: "write", text: "familiar  ≠  remembered", x: 140, y: 650, size: 56 },
          ],
        },
      },
      {
        id: "test",
        shape: "target",
        chapter: "Test yourself",
        narration:
          "{title}The strongest method is simple. {book}Close the book, {pull}and try to pull the answer out of your own head. {hard}It feels harder, and that's the point. {strong}Every time you retrieve a memory, it gets stronger. {cite}In one famous study, students who tested themselves remembered far more a week later than students who just reread.",
        cues: {
          title: [
            { kind: "write", text: "method one", x: 140, y: 100, size: 42, ink: "blue" },
            { kind: "write", text: "Test yourself", x: 140, y: 180, size: 96, ink: "yellow", font: "title" },
          ],
          book: [
            { kind: "path", d: "M 210 370 L 450 340 L 452 572 L 212 602 Z", width: 6 },
            { kind: "path", d: "M 210 370 L 178 386 L 180 618 L 212 602 M 235 400 L 420 377 M 235 440 L 420 417", width: 4 },
          ],
          pull: [
            {
              kind: "path",
              d: "M 660 480 C 600 470 615 385 680 392 C 690 335 775 325 795 368 C 835 325 912 355 890 408 C 945 428 922 510 865 508 C 852 560 760 566 742 528 C 700 560 636 528 660 480 Z",
              width: 6,
            },
            { kind: "write", text: "?", x: 760, y: 480, size: 90, ink: "blue", font: "title", anchor: "middle" },
            { kind: "path", d: "M 905 440 Q 990 370 1080 410 M 1080 410 L 1038 384 M 1080 410 L 1044 438", ink: "pink", width: 6 },
            { kind: "write", text: "answer!", x: 1095, y: 430, size: 60, ink: "pink" },
          ],
          hard: [{ kind: "write", text: "harder now  =  stronger later", x: 180, y: 720, size: 58 }],
          strong: [
            { kind: "path", d: "M 1160 720 L 1158 540 M 1124 576 L 1158 532 L 1194 574", ink: "yellow", width: 7 },
          ],
          cite: [{ kind: "write", text: "Roediger & Karpicke, 2006", x: 180, y: 810, size: 36, ink: "blue" }],
        },
      },
      {
        id: "space",
        shape: "calendar",
        chapter: "Space it out",
        narration:
          "{title}Method two: don't cram. {c1}Review a little, one day later. {c2}Then a few days after that. {c3}Then a week. {flat}Each review lifts the curve back up, and it falls more slowly every time. {plan}I'll schedule these reviews for you, so you never have to guess.",
        cues: {
          title: [
            { kind: "write", text: "method two", x: 140, y: 100, size: 42, ink: "blue" },
            { kind: "write", text: "Space it out", x: 140, y: 180, size: 96, ink: "yellow", font: "title" },
            { kind: "path", d: "M 160 270 L 160 720 L 1210 720", width: 5, rough: 0.6 },
          ],
          c1: [
            { kind: "path", d: "M 170 290 C 205 460, 250 530, 330 565", ink: "yellow", width: 7 },
            { kind: "path", d: "M 330 565 L 330 300", width: 3, opacity: 0.6 },
            { kind: "write", text: "day 1", x: 330, y: 770, size: 38, ink: "blue", anchor: "middle" },
          ],
          c2: [
            { kind: "path", d: "M 330 300 C 400 425, 470 475, 600 505", ink: "yellow", width: 7 },
            { kind: "path", d: "M 600 505 L 600 300", width: 3, opacity: 0.6 },
            { kind: "write", text: "day 4", x: 600, y: 770, size: 38, ink: "blue", anchor: "middle" },
          ],
          c3: [
            { kind: "path", d: "M 600 300 C 700 380, 820 412, 960 432", ink: "yellow", width: 7 },
            { kind: "path", d: "M 960 432 L 960 300", width: 3, opacity: 0.6 },
            { kind: "write", text: "day 11", x: 960, y: 770, size: 38, ink: "blue", anchor: "middle" },
          ],
          flat: [
            { kind: "path", d: "M 960 300 C 1040 328, 1120 342, 1200 350", ink: "yellow", width: 7 },
            { kind: "write", text: "falls slower each time", x: 560, y: 650, size: 48, ink: "pink" },
          ],
          plan: [
            { kind: "write", text: "I'll plan these for you", x: 820, y: 180, size: 52, ink: "pink" },
            { kind: "path", d: "M 1330 150 L 1352 176 L 1400 118", ink: "pink", width: 7 },
          ],
        },
      },
      {
        id: "mix",
        shape: "star",
        chapter: "Mix and explain",
        narration:
          "Two more tricks. {block}When you practise, don't do ten of the same problem in a row. {mix}Mix different types together. {mixed}It feels harder, but you learn to choose the right method. {why}And whenever you learn something, ask yourself why it's true. {explain}Putting it in your own words is how ideas connect.",
        cues: {
          block: [
            { kind: "write", text: "blocked", x: 140, y: 175, size: 42, ink: "blue" },
            { kind: "write", text: "A A A   B B B   C C C", x: 140, y: 255, size: 68 },
          ],
          mix: [
            { kind: "write", text: "mixed", x: 140, y: 360, size: 42, ink: "blue" },
            { kind: "write", text: "A C B   B A C   C B A", x: 140, y: 440, size: 68, ink: "yellow" },
          ],
          mixed: [{ kind: "write", text: "harder now, better later", x: 140, y: 550, size: 52, ink: "pink" }],
          why: [{ kind: "write", text: "Why?", x: 940, y: 330, size: 170, ink: "pink", font: "title" }],
          explain: [
            {
              kind: "path",
              d: "M 900 420 Q 900 380 950 380 L 1230 380 Q 1270 380 1270 420 L 1270 500 Q 1270 540 1230 540 L 1010 540 L 950 595 L 965 540 Q 900 540 900 500 Z",
              width: 5,
            },
            { kind: "write", text: "because...", x: 950, y: 482, size: 60 },
          ],
        },
      },
      {
        id: "plan",
        shape: "clock",
        chapter: "Your plan",
        narration:
          "{title}So here's the plan. {l1}Test yourself instead of rereading. {l2}Space your reviews out. {l3}Mix it up, and ask why. {me}I'll build your schedule, and I'll make you think instead of handing you answers. {quiz}Now let's practise what we just learned. Three quick questions, from memory.",
        cues: {
          title: [{ kind: "write", text: "Your study plan", x: 140, y: 175, size: 96, font: "title" }],
          l1: [
            { kind: "path", d: "M 150 252 L 202 250 L 204 302 L 152 304 Z", width: 4 },
            { kind: "write", text: "Test yourself, don't reread", x: 240, y: 296, size: 58 },
            { kind: "path", d: "M 158 276 L 176 296 L 214 240", ink: "yellow", width: 7, dur: 0.35 },
          ],
          l2: [
            { kind: "path", d: "M 150 362 L 202 360 L 204 412 L 152 414 Z", width: 4 },
            { kind: "write", text: "Space out your reviews", x: 240, y: 406, size: 58 },
            { kind: "path", d: "M 158 386 L 176 406 L 214 350", ink: "yellow", width: 7, dur: 0.35 },
          ],
          l3: [
            { kind: "path", d: "M 150 472 L 202 470 L 204 522 L 152 524 Z", width: 4 },
            { kind: "write", text: "Mix it up, and ask why", x: 240, y: 516, size: 58 },
            { kind: "path", d: "M 158 496 L 176 516 L 214 460", ink: "yellow", width: 7, dur: 0.35 },
          ],
          me: [{ kind: "write", text: "I plan. You think.", x: 150, y: 660, size: 70, ink: "pink" }],
          quiz: [{ kind: "write", text: "Quick quiz", x: 830, y: 660, size: 84, ink: "yellow", font: "title" }],
        },
      },
    ],
    quiz: [
      {
        q: "What is the single strongest way to study?",
        answer: "Test yourself: close the book and pull the answer out of memory (retrieval practice).",
        keywords: ["test", "quiz", "recall", "retriev", "memory", "flashcard", "close"],
      },
      {
        q: "Why does rereading feel like it works, even when it doesn't?",
        answer: "The page feels familiar, so you think you know it. That's the illusion of fluency.",
        keywords: ["familiar", "fluen", "illusion", "feel", "recogn", "easy"],
      },
      {
        q: "You learned something today. When should you review it?",
        answer: "Spread it out: about a day later, then a few days later, then a week later.",
        keywords: ["day", "tomorrow", "spac", "spread", "week", "later", "interval"],
      },
    ],
  };
}
