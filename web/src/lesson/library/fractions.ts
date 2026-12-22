import type { LessonBlueprint } from "../blueprint";
import type { Level } from "../types";

const lessons: Record<Level, LessonBlueprint> = {
  child: {
    title: "Fractions are sharing",
    summary: "What a fraction is, what its two numbers mean, and why one eighth is smaller than one half.",
    scenes: [
      {
        chapter: "A pizza to share",
        doodle: "pie",
        narration: "Imagine you and a friend share a pizza. {0}If you cut it into two equal pieces, you each get one half. {1}That's what fractions are: equal parts of a whole.",
        block: { type: "title", title: "Fractions are sharing", subtitle: "Cutting a whole into equal parts" },
      },
      {
        chapter: "The big word",
        narration: "Here's the big word. {0}Fraction. {1}It means a part of something that's cut into equal pieces. {2}If a pizza has four slices and you eat one, you ate one quarter.",
        block: { type: "term", term: "Fraction", definition: "A part of something cut into equal pieces", example: "1 slice of a 4-slice pizza is 1/4" },
      },
      {
        chapter: "Top and bottom",
        narration: "A fraction has two numbers. {0}The top number tells you how many pieces you have. {1}The bottom number tells you how many equal pieces there are in all.",
        block: {
          type: "compare",
          heading: "Two numbers",
          left: { label: "Top", points: ["Pieces you have"] },
          right: { label: "Bottom", points: ["Pieces in all"] },
        },
      },
      {
        chapter: "Which is bigger?",
        doodle: "question",
        narration:
          "Here's a tricky one. Is one eighth bigger than one half? {0}One half is a big piece. {1}One quarter is smaller. {2}One eighth is even smaller, because the more pieces you cut, the smaller each one gets.",
        block: {
          type: "bars",
          heading: "Which slice is bigger?",
          bars: [
            { label: "One half", value: 50, display: "1/2" },
            { label: "One quarter", value: 25, display: "1/4" },
            { label: "One eighth", value: 12.5, display: "1/8" },
          ],
        },
      },
      {
        chapter: "Say it back",
        doodle: "star",
        narration: "Let's say it together. {0}Fractions are equal parts. {1}The top number is the pieces you have. {2}The bottom number is the pieces in all. {3}And more pieces means smaller slices.",
        block: { type: "points", heading: "Remember", points: ["Fractions are equal parts", "Top: pieces you have", "Bottom: pieces in all", "More pieces, smaller slices"] },
      },
    ],
    quiz: [
      { q: "A cake is cut into 4 equal pieces and you eat 1. What fraction did you eat?", answer: "One quarter, written 1/4.", keywords: ["1/4", "quarter", "fourth"] },
      { q: "What does the bottom number of a fraction tell you?", answer: "How many equal pieces the whole is cut into.", keywords: ["how many", "pieces", "all", "total", "equal"] },
      { q: "Which is bigger, one half or one eighth?", answer: "One half. The more pieces you cut, the smaller each piece is.", keywords: ["1/2", "half"] },
    ],
  },
  teen: {
    title: "Fractions, without the fear",
    summary: "Fractions as division, equivalent fractions, and how to add fractions with different denominators.",
    scenes: [
      {
        chapter: "The secret",
        doodle: "pie",
        narration: "Here's the secret most people miss. {0}A fraction is just a division waiting to happen. {1}Three quarters means three divided by four, which is zero point seven five.",
        block: { type: "title", title: "A fraction is a division", subtitle: "3/4 means 3 ÷ 4 = 0.75" },
      },
      {
        chapter: "Two parts",
        narration: "Every fraction has two parts. {0}The numerator, on top, counts the parts you have. {1}The denominator, underneath, says how many equal parts make the whole.",
        block: {
          type: "compare",
          heading: "Two parts",
          left: { label: "Numerator", points: ["The top number", "Parts you have"] },
          right: { label: "Denominator", points: ["The bottom number", "Equal parts in the whole"] },
        },
      },
      {
        chapter: "Same amount",
        doodle: "pie",
        narration:
          "Fractions can look different and still be equal. {0}Take one half. {1}Multiply the top and the bottom by the same number, here two. {2}You get two quarters: the same amount, cut into more pieces.",
        block: { type: "equation", heading: "Equivalent fractions", lines: ["1/2", "= (1 x 2) / (2 x 2)", "= 2/4"] },
      },
      {
        chapter: "Adding",
        narration:
          "Now adding. You can only add pieces of the same size. {0}So first, find a common denominator. {1}Rewrite both fractions with it. {2}Add the numerators. {3}Keep the denominator. One half plus one quarter becomes two quarters plus one quarter: three quarters.",
        block: { type: "steps", heading: "Adding fractions", steps: ["Find a common denominator", "Rewrite both fractions", "Add the numerators", "Keep the denominator"] },
      },
      {
        chapter: "Recap",
        doodle: "star",
        narration: "From memory now. {0}A fraction is a division. {1}The numerator counts the parts you have. {2}Scale top and bottom together for an equivalent fraction. {3}And only add pieces of the same size.",
        block: { type: "points", heading: "Remember", points: ["A fraction is a division", "Numerator: parts you have", "Scale top and bottom together", "Add same-size pieces only"] },
      },
    ],
    quiz: [
      { q: "What is 3/4 as a decimal?", answer: "0.75, because 3 divided by 4 is 0.75.", keywords: ["0.75", ".75", "75"] },
      { q: "How do you make an equivalent fraction?", answer: "Multiply or divide the top and bottom by the same number.", keywords: ["same number", "multiply", "divide", "both", "top and bottom"] },
      { q: "What is 1/2 + 1/4?", answer: "3/4. Rewrite 1/2 as 2/4, then 2/4 + 1/4 = 3/4.", keywords: ["3/4", "three quarters", "three fourths", "0.75"] },
    ],
  },
  adult: {
    title: "Fractions, decimals and percentages",
    summary: "One idea in three forms, and how to use it to compare prices and scale a recipe.",
    scenes: [
      {
        chapter: "One idea",
        doodle: "pie",
        narration: "Fractions, decimals and percentages are one idea in three different outfits. {0}Once you see that, everyday maths gets much easier. {1}Let's connect them.",
        block: { type: "title", title: "One idea, three outfits", subtitle: "Fractions, decimals and percentages" },
      },
      {
        chapter: "Converting",
        narration: "Start with three quarters. {0}A fraction is a division. {1}Three divided by four is zero point seven five. {2}Multiply by a hundred, and you have seventy five percent.",
        block: { type: "equation", heading: "Converting", lines: ["3/4", "= 3 ÷ 4 = 0.75", "= 75%"] },
      },
      {
        chapter: "Comparing",
        doodle: "magnifier",
        narration: "Which is bigger: five eighths or three fifths? {0}Turn each into a decimal. Five eighths is zero point six two five. {1}Three fifths is zero point six. So five eighths wins, just.",
        block: {
          type: "compare",
          heading: "Which is bigger?",
          left: { label: "5/8", points: ["= 0.625", "Slightly bigger"] },
          right: { label: "3/5", points: ["= 0.6"] },
        },
      },
      {
        chapter: "Scaling a recipe",
        narration:
          "Fractions shine when you scale things. {0}Say a recipe serves four, and you need six. {1}The scale factor is six over four, which is three halves. {2}So three quarters of a cup of flour, times three halves, {3}is nine eighths: a little over one cup.",
        block: { type: "steps", heading: "Scaling a recipe", steps: ["Serves 4, you need 6", "Factor: 6/4 = 3/2", "3/4 cup x 3/2", "= 9/8, about 1 1/8 cups"] },
      },
      {
        chapter: "Recap",
        doodle: "star",
        narration: "To recap. {0}A fraction is a division. {1}A decimal times a hundred is a percentage. {2}Compare fractions by turning them into decimals. {3}And scale anything with a single factor.",
        block: { type: "points", heading: "Key ideas", points: ["A fraction is a division", "Decimal x 100 = percent", "Compare as decimals", "Scale with one factor"] },
      },
    ],
    quiz: [
      { q: "Write 2/5 as a percentage.", answer: "40%. 2 divided by 5 is 0.4, and 0.4 × 100 = 40.", keywords: ["40"] },
      { q: "Which is bigger, 5/8 or 3/5?", answer: "5/8. It is 0.625, and 3/5 is 0.6.", keywords: ["5/8", "five eighths", "0.625"] },
      { q: "A recipe for 4 needs 3/4 cup of sugar. How much for 6?", answer: "9/8 of a cup, a little over one cup (3/4 × 3/2).", keywords: ["9/8", "1 1/8", "1.125", "one and an eighth"] },
    ],
  },
};

export default lessons;
