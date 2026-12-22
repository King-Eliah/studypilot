import type { LessonBlueprint } from "../blueprint";
import type { Level } from "../types";

// Facts: NHS / American Heart Association basics; WHO activity guideline (150 minutes a week).

const lessons: Record<Level, LessonBlueprint> = {
  child: {
    title: "Your amazing heart",
    summary: "What your heart does, what blood carries, and why your heart speeds up when you run.",
    scenes: [
      {
        chapter: "Thump thump",
        doodle: "heart",
        narration: "Put your hand on your chest. Can you feel a thump? {0}That's your heart, and it's a pump. {1}It never stops, even when you're fast asleep.",
        block: { type: "title", title: "Your heart is a pump", subtitle: "It beats all day and all night" },
      },
      {
        chapter: "What it pumps",
        doodle: "drop",
        narration: "Your heart pumps something very important. {0}Blood. {1}Blood carries food and air all around your body. {2}It takes air from your lungs all the way to your toes.",
        block: { type: "term", term: "Blood", definition: "A red liquid that carries food and air around your body", example: "it takes air from your lungs to your toes" },
      },
      {
        chapter: "Round and round",
        doodle: "heart",
        narration:
          "Blood goes round in a loop. {0}The heart pumps it out. {1}Your body uses the air it carries. {2}Then the blood comes back to the heart. {3}The heart sends it to the lungs for fresh air, and round it goes again.",
        block: { type: "cycle", heading: "Blood's trip", stages: ["Heart pumps", "Body uses air", "Back to heart", "Lungs fill it up"] },
      },
      {
        chapter: "Fast and slow",
        narration: "Your heart can change speed. {0}When you sleep, it beats slowly. {1}When you sit, a bit faster. {2}And when you run, it speeds right up, to get more air to your muscles.",
        block: {
          type: "bars",
          heading: "How fast it beats",
          bars: [
            { label: "Sleeping", value: 40, display: "slow" },
            { label: "Sitting", value: 55, display: "medium" },
            { label: "Running", value: 95, display: "fast!" },
          ],
        },
      },
      {
        chapter: "Say it back",
        doodle: "star",
        narration: "Can you remember? {0}Your heart is a pump. {1}Blood carries food and air. {2}It goes round and round in a loop. {3}And running makes your heart beat faster.",
        block: { type: "points", heading: "Remember", points: ["Your heart is a pump", "Blood carries food and air", "It goes round in a loop", "Running makes it beat faster"] },
      },
    ],
    quiz: [
      { q: "What does your heart pump?", answer: "Blood.", keywords: ["blood"] },
      { q: "What does blood carry around your body?", answer: "Food and air: the oxygen your body needs.", keywords: ["air", "oxygen", "food"] },
      { q: "Why does your heart beat faster when you run?", answer: "To send more air to your muscles.", keywords: ["air", "oxygen", "muscle", "energy"] },
    ],
  },
  teen: {
    title: "How your heart works",
    summary: "The heart as two pumps, the route blood takes, and what valves, arteries and veins do.",
    scenes: [
      {
        chapter: "Two pumps",
        doodle: "heart",
        narration: "Your heart beats around a hundred thousand times a day. {0}And it isn't one pump, it's two, side by side. {1}Each side has a different job.",
        block: { type: "title", title: "A double pump", subtitle: "Two sides, two jobs" },
      },
      {
        chapter: "Right and left",
        narration:
          "Here's the split. {0}The right side collects used blood from the body and sends it to the lungs. {1}The left side takes fresh, oxygen rich blood from the lungs and pumps it out to the body.",
        block: {
          type: "compare",
          heading: "Two sides",
          left: { label: "Right side", points: ["Blood in from the body", "Pumps it to the lungs"] },
          right: { label: "Left side", points: ["Blood in from the lungs", "Pumps it to the body"] },
        },
      },
      {
        chapter: "The route",
        doodle: "heart",
        narration:
          "Put together, it's a figure of eight. {0}From the right side, {1}blood goes to the lungs to pick up oxygen. {2}It returns to the left side, {3}which pumps it round the body, and back to the right side again.",
        block: { type: "cycle", heading: "Double circulation", stages: ["Right side", "Lungs", "Left side", "Body"] },
      },
      {
        chapter: "One way only",
        narration: "So what stops blood flowing backwards? {0}Valves. {1}They're flaps that only open one way. {2}The lub dub sound of your heartbeat is your valves snapping shut.",
        block: { type: "term", term: "Valves", definition: "Flaps inside the heart that let blood flow only one way", example: "the lub-dub of a heartbeat is valves closing" },
      },
      {
        chapter: "The tubes",
        narration:
          "Blood travels in two kinds of tubes. {0}Arteries carry blood away from the heart, under high pressure, so their walls are thick and stretchy. {1}Veins bring blood back, and they have valves of their own to stop it slipping backwards.",
        block: {
          type: "compare",
          heading: "Arteries and veins",
          left: { label: "Arteries", points: ["Away from the heart", "Thick, stretchy walls"] },
          right: { label: "Veins", points: ["Back to the heart", "Valves stop backflow"] },
        },
      },
      {
        chapter: "Recap",
        doodle: "star",
        narration: "Without looking back. {0}The heart is two pumps side by side. {1}The right side sends blood to the lungs. {2}The left side sends it to the body. {3}And valves keep it flowing one way.",
        block: { type: "points", heading: "Remember", points: ["Two pumps side by side", "Right side: to the lungs", "Left side: to the body", "Valves keep flow one way"] },
      },
    ],
    quiz: [
      { q: "Where does the right side of the heart send blood?", answer: "To the lungs, to pick up oxygen.", keywords: ["lung"] },
      { q: "What do the heart's valves do?", answer: "They let blood flow only one way, so it can't flow backwards.", keywords: ["one way", "backward", "back"] },
      { q: "Do arteries carry blood towards or away from the heart?", answer: "Away from the heart.", keywords: ["away"] },
    ],
  },
  adult: {
    title: "The heart, as an engineer sees it",
    summary: "Two circuits, cardiac output, what a blood pressure reading means, and what keeps the pump healthy.",
    scenes: [
      {
        chapter: "The job",
        doodle: "heart",
        narration: "At rest, your heart moves around five litres of blood every minute. {0}It does that for a lifetime, without a break. {1}Here's how it's built for the job.",
        block: { type: "title", title: "A pump that never rests", subtitle: "About 5 litres a minute, for life" },
      },
      {
        chapter: "Two circuits",
        narration:
          "The heart runs two circuits in series. {0}The right heart pumps blood {1}through the lungs, where it picks up oxygen. {2}The left heart, with the thickest muscle, {3}drives it round the whole body.",
        block: { type: "cycle", heading: "Two circuits", stages: ["Right heart", "Lungs", "Left heart", "Body"] },
      },
      {
        chapter: "Cardiac output",
        narration:
          "The key number is cardiac output. {0}It's heart rate times stroke volume, the blood pushed out with each beat. {1}At seventy beats a minute and seventy millilitres a beat, {2}that's about five litres a minute.",
        block: { type: "equation", heading: "Cardiac output", lines: ["CO = HR x SV", "= 70/min x 70 mL", "≈ 4.9 L/min"] },
      },
      {
        chapter: "Blood pressure",
        doodle: "target",
        narration:
          "That flow creates pressure. {0}Blood pressure. {1}It's the force of blood against your artery walls. {2}A reading like one twenty over eighty is the pressure during a beat, over the pressure between beats.",
        block: { type: "term", term: "Blood pressure", definition: "The force of blood on artery walls, measured at two moments", example: "120/80: during a beat over between beats" },
      },
      {
        chapter: "Keeping it healthy",
        doodle: "heart",
        narration:
          "What keeps the pump working well? {0}Regular movement, around a hundred and fifty minutes of moderate activity a week. {1}Not smoking. {2}Knowing your blood pressure. {3}And decent sleep.",
        block: { type: "points", heading: "Looking after it", points: ["Move 150 minutes a week", "Don't smoke", "Know your blood pressure", "Sleep well"] },
      },
    ],
    quiz: [
      { q: "Which two numbers multiply to give cardiac output?", answer: "Heart rate and stroke volume.", keywords: ["rate", "stroke", "volume"] },
      { q: "In a reading of 120/80, what does the 80 measure?", answer: "The pressure between beats, when the heart relaxes (diastolic pressure).", keywords: ["between", "relax", "diastol", "rest"] },
      { q: "Which side of the heart pumps blood to the body?", answer: "The left side.", keywords: ["left"] },
    ],
  },
};

export default lessons;
