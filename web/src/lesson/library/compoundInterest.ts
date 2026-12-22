import type { LessonBlueprint } from "../blueprint";
import type { Level } from "../types";

// Every figure is computed, not remembered: 1.1^5 = 1.61, 1.1^10 = 2.59, 1.05^10 = 1.629,
// 1.07^10/20/30 = 1.967/3.870/7.612, (1 + 0.05/12)^120 = 1.647, 200 a month at 7% (monthly) for
// 40 years = ~525,000 and for 30 years = ~244,000. The "eighth wonder" quote is not Einstein's.

const lessons: Record<Level, LessonBlueprint> = {
  child: {
    title: "Money that grows",
    summary: "What interest is, and how saving early makes your money grow like a snowball.",
    scenes: [
      {
        chapter: "A snowball",
        doodle: "coin",
        narration: "What if your money could grow all by itself? {0}It can, a little, if you save it. {1}And it grows like a snowball rolling down a hill.",
        block: { type: "title", title: "Money that grows", subtitle: "Like a snowball rolling downhill" },
      },
      {
        chapter: "The magic word",
        narration: "Here's the magic word. {0}Interest. {1}It's extra money a bank gives you for keeping your savings there. {2}Save a hundred coins, and after a year you might get ten more.",
        block: { type: "term", term: "Interest", definition: "Extra money a bank gives you for saving with them", example: "save 100 coins, get 10 more after a year" },
      },
      {
        chapter: "The snowball",
        narration:
          "Now watch the snowball. {0}After one year, a hundred coins become a hundred and ten. {1}The next year, you get interest on all hundred and ten, so you have a hundred and twenty one. {2}You're earning interest on your interest!",
        block: { type: "steps", heading: "The snowball", steps: ["Year 1: 100 becomes 110", "Year 2: 110 becomes 121", "Interest on your interest!"] },
      },
      {
        chapter: "Wait longer",
        doodle: "growth",
        narration: "Leave it longer and it grows even faster. {0}You start with a hundred coins. {1}After five years, you'd have about a hundred and sixty one. {2}After ten years, about two hundred and fifty nine!",
        block: {
          type: "bars",
          heading: "Saving 100 coins",
          bars: [
            { label: "At the start", value: 39, display: "100" },
            { label: "After 5 years", value: 62, display: "161" },
            { label: "After 10 years", value: 100, display: "259" },
          ],
        },
      },
      {
        chapter: "Say it back",
        doodle: "star",
        narration: "Can you remember? {0}Save your money in a bank. {1}Interest is extra money. {2}You even get interest on your interest. {3}So start early, and it grows more.",
        block: { type: "points", heading: "Remember", points: ["Save money in a bank", "Interest is extra money", "Interest on interest", "Start early, it grows more"] },
      },
    ],
    quiz: [
      { q: "What is interest?", answer: "Extra money the bank gives you for saving with them.", keywords: ["extra", "more money", "bank", "reward"] },
      { q: "Why does the snowball get bigger every year?", answer: "Because you get interest on your interest too.", keywords: ["interest"] },
      { q: "Is it better to start saving early or late?", answer: "Early, because your money has longer to grow.", keywords: ["early", "soon", "young"] },
    ],
  },
  teen: {
    title: "Compound interest",
    summary: "Simple versus compound interest, the formula, the rule of 72, and why it can work against you.",
    scenes: [
      {
        chapter: "Interest on interest",
        doodle: "growth",
        narration: "There's a famous quote, often wrongly credited to Einstein, calling compound interest the eighth wonder of the world. {0}Whoever said it had a point. {1}It's why starting early can beat saving more.",
        block: { type: "title", title: "Interest on interest", subtitle: "Why starting early beats saving more" },
      },
      {
        chapter: "Simple or compound",
        narration:
          "There are two kinds of interest. {0}Simple interest is paid only on what you put in, so it grows in a straight line. {1}Compound interest is paid on your interest too, so the growth keeps speeding up.",
        block: {
          type: "compare",
          heading: "Two kinds of interest",
          left: { label: "Simple", points: ["Only on what you put in", "Grows in a straight line"] },
          right: { label: "Compound", points: ["On the interest too", "Grows faster and faster"] },
        },
      },
      {
        chapter: "The formula",
        narration:
          "Here's the formula. {0}The amount equals the principal, times one plus the rate, to the power of the number of years. {1}Put a thousand in at five percent for ten years, {2}and you end up with about one thousand six hundred and twenty nine.",
        block: { type: "equation", heading: "The formula", lines: ["A = P x (1 + r)^n", "= 1000 x 1.05^10", "≈ 1629"] },
      },
      {
        chapter: "Time is the secret",
        doodle: "coin",
        narration:
          "Time is the secret ingredient. {0}A thousand at seven percent a year roughly doubles in ten years. {1}In twenty years it's nearly four times as much. {2}In thirty, over seven and a half times, without adding a penny.",
        block: {
          type: "bars",
          heading: "1,000 at 7% a year",
          bars: [
            { label: "After 10 years", value: 26, display: "1,967" },
            { label: "After 20 years", value: 51, display: "3,870" },
            { label: "After 30 years", value: 100, display: "7,612" },
          ],
        },
      },
      {
        chapter: "A shortcut",
        doodle: "clock",
        narration:
          "Here's a shortcut worth remembering. {0}The rule of seventy two. {1}Divide seventy two by the interest rate to estimate how many years your money takes to double. {2}At six percent, that's about twelve years.",
        block: { type: "term", term: "Rule of 72", definition: "72 ÷ interest rate ≈ years for money to double", example: "at 6%, money doubles in about 12 years" },
      },
      {
        chapter: "Recap",
        doodle: "star",
        narration:
          "To recap. {0}Compound interest is interest on interest. {1}Time matters more than anything. {2}The rule of seventy two estimates doubling time. {3}And careful: on debt, like credit cards, it works against you.",
        block: { type: "points", heading: "Remember", points: ["Interest on interest", "Time matters most", "Rule of 72 for doubling", "On debt, it works against you"] },
      },
    ],
    quiz: [
      { q: "What's the difference between simple and compound interest?", answer: "Simple interest is only on the original amount. Compound interest is also paid on interest already earned.", keywords: ["interest on", "on the interest", "original", "already"] },
      { q: "Roughly how long does money take to double at 8% a year?", answer: "About 9 years, by the rule of 72 (72 ÷ 8 = 9).", keywords: ["9", "nine"] },
      { q: "When does compound interest work against you?", answer: "On debt, like credit cards and loans, where the interest compounds on what you owe.", keywords: ["debt", "credit", "borrow", "loan", "owe"] },
    ],
  },
  adult: {
    title: "Compounding and your money",
    summary: "The general formula, why ten years of head start matters so much, APR versus APY, and what to do about it.",
    scenes: [
      {
        chapter: "The quiet force",
        doodle: "growth",
        narration: "Compounding is behind almost every long term money decision. {0}Your pension, your mortgage, your credit card. {1}Understanding it changes how you choose.",
        block: { type: "title", title: "The quiet force", subtitle: "Compounding, for savings and for debt" },
      },
      {
        chapter: "The formula",
        narration:
          "Here's the general formula. {0}Principal, times one plus the rate divided by the compounding periods, raised to periods times years. {1}Ten thousand at five percent, compounded monthly for ten years, {2}grows to about sixteen thousand four hundred and seventy.",
        block: { type: "equation", heading: "Compounding", lines: ["A = P(1 + r/n)^(nt)", "10,000 at 5%, monthly, 10y", "≈ 16,470"] },
      },
      {
        chapter: "Ten years early",
        doodle: "calendar",
        narration:
          "Here's why starting early matters, assuming seven percent a year. {0}Invest two hundred a month from age twenty five, and by sixty five you'd have around five hundred and twenty five thousand. {1}Start at thirty five, and it's about two hundred and forty four thousand: less than half.",
        block: {
          type: "bars",
          heading: "200 a month until 65",
          bars: [
            { label: "Start at 25", value: 100, display: "~525k" },
            { label: "Start at 35", value: 46, display: "~244k" },
          ],
        },
      },
      {
        chapter: "The small print",
        narration:
          "Watch the small print. {0}An APR is the yearly rate before compounding, common on loans. {1}APY, called AER in the UK, includes compounding, so it shows what you really earn or pay.",
        block: {
          type: "compare",
          heading: "APR vs APY",
          left: { label: "APR", points: ["Rate before compounding", "Common on loans"] },
          right: { label: "APY / AER", points: ["Includes compounding", "What you really get"] },
        },
      },
      {
        chapter: "What to do",
        doodle: "coin",
        narration:
          "So, practically. {0}Start early, even with small amounts. {1}Clear high interest debt first, because it compounds against you. {2}Compare APY, not just APR. {3}And remember that fees compound too.",
        block: { type: "points", heading: "Putting it to work", points: ["Start early, even small", "Clear high-interest debt first", "Compare APY, not APR", "Fees compound too"] },
      },
    ],
    quiz: [
      { q: "Why does starting ten years earlier make such a big difference?", answer: "The money compounds for longer, and the final years of growth are the largest.", keywords: ["longer", "time", "compound"] },
      { q: "What does APY include that APR doesn't?", answer: "The effect of compounding.", keywords: ["compound"] },
      { q: "Which should you usually tackle first: high-interest debt or extra saving?", answer: "High-interest debt, because it compounds against you faster than most savings grow.", keywords: ["debt"] },
    ],
  },
};

export default lessons;
