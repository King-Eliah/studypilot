import type { LessonBlueprint } from "../blueprint";
import type { Level } from "../types";

// Facts: USGS Water Science School (distribution of Earth's water; cloud droplet vs raindrop size).

const lessons: Record<Level, LessonBlueprint> = {
  child: {
    title: "Where rain comes from",
    summary: "Follow one drop of water on its trip from the sea, up to the clouds, and back down as rain.",
    scenes: [
      {
        chapter: "One little drop",
        doodle: "drop",
        narration: "Let's follow one tiny drop of water. {0}It goes on the same trip again and again, forever. {1}This trip is called the water cycle.",
        block: { type: "title", title: "A drop's big trip", subtitle: "The water cycle goes round and round" },
      },
      {
        chapter: "Up and down",
        doodle: "sun",
        narration:
          "Here's the whole trip. {0}The sun warms the sea, and the water floats up as invisible steam. {1}Up high it gets cold and turns into clouds. {2}When the clouds get heavy, down comes the rain. {3}The rain runs into rivers and back to the sea.",
        block: { type: "cycle", heading: "The water cycle", stages: ["Sun warms it up", "Clouds", "Rain", "Back to the sea"] },
      },
      {
        chapter: "Vanishing puddles",
        doodle: "sun",
        narration:
          "Have you ever seen a puddle disappear on a sunny day? {0}That's evaporation. {1}The sun's heat turns the water into a gas that floats away. {2}Your wet swimsuit dries the same way.",
        block: { type: "term", term: "Evaporation", definition: "Heat turns water into a gas you can't see", example: "a wet swimsuit drying in the sun" },
      },
      {
        chapter: "Why rain falls",
        narration:
          "Here's a puzzle. Why don't clouds fall down? {0}Cloud drops are super tiny, so the air holds them up like a feather. {1}They bump together and grow into big raindrops, and big drops are too heavy to float.",
        block: {
          type: "compare",
          heading: "Cloud or rain?",
          left: { label: "Cloud drop", points: ["Super tiny", "Floats like a feather"] },
          right: { label: "Raindrop", points: ["Big and heavy", "Falls down"] },
        },
      },
      {
        chapter: "Say it back",
        doodle: "star",
        narration: "Can you say the trip back to me? {0}Sun warms the water. {1}It floats up and makes clouds. {2}Rain falls. {3}And it all goes back to the sea.",
        block: { type: "steps", heading: "The trip again", steps: ["Sun warms the water", "It floats up into clouds", "Rain falls down", "Back to the sea"] },
      },
    ],
    quiz: [
      { q: "What makes the water float up into the sky?", answer: "The sun warms it, and it turns into a gas that floats up.", keywords: ["sun", "heat", "warm", "hot"] },
      { q: "Why do raindrops fall but clouds float?", answer: "Raindrops are big and heavy. Cloud drops are so tiny the air holds them up.", keywords: ["heavy", "big", "tiny", "small"] },
      { q: "Where does the rain go after it falls?", answer: "Into rivers and back to the sea, and then the trip starts again.", keywords: ["sea", "ocean", "river", "lake"] },
    ],
  },
  teen: {
    title: "The water cycle",
    summary: "How the same water keeps moving between oceans, air and land, and what drives each step.",
    scenes: [
      {
        chapter: "Old water",
        doodle: "drop",
        narration: "Here's a strange thought. {0}The water in your glass may once have fallen as rain on dinosaurs. {1}That's because Earth keeps reusing the same water, in a loop called the water cycle.",
        block: { type: "title", title: "Same water, forever", subtitle: "Earth recycles every drop" },
      },
      {
        chapter: "Four stages",
        doodle: "sun",
        narration:
          "The loop has four stages. {0}The sun heats oceans and lakes, and water evaporates into vapour. {1}Higher up, the vapour cools and condenses into droplets: clouds. {2}When droplets grow heavy, they fall as precipitation. {3}The water collects in rivers, oceans and underground, and it starts again.",
        block: { type: "cycle", heading: "The water cycle", stages: ["Evaporation", "Condensation", "Precipitation", "Collection"] },
      },
      {
        chapter: "The engine",
        doodle: "sun",
        narration:
          "The whole cycle runs on one thing. {0}Evaporation. {1}It's liquid water turning into a gas when it gains heat energy. {2}You've seen it every time a puddle vanishes on a sunny afternoon.",
        block: { type: "term", term: "Evaporation", definition: "Liquid water becoming water vapour as it gains heat energy", example: "a puddle vanishing on a sunny afternoon" },
      },
      {
        chapter: "Why clouds float",
        narration:
          "Before I explain, guess: why don't clouds just fall? {0}Cloud droplets are tiny, light enough for rising air to hold them up. {1}They collide and merge until they're about a hundred times wider, and then gravity wins.",
        block: {
          type: "compare",
          heading: "Clouds vs rain",
          left: { label: "Cloud droplet", points: ["About 0.02 mm across", "Held up by rising air"] },
          right: { label: "Raindrop", points: ["About 100 times wider", "Heavy enough to fall"] },
        },
      },
      {
        chapter: "Where it all is",
        doodle: "globe",
        narration:
          "Most water isn't where you'd guess. {0}About ninety seven percent is salty ocean. {1}Most fresh water is frozen in ice, {2}or hidden underground. {3}Rivers and lakes hold only a tiny fraction.",
        block: {
          type: "bars",
          heading: "Where Earth's water is",
          bars: [
            { label: "Oceans", value: 97, display: "97%" },
            { label: "Ice and glaciers", value: 2, display: "about 2%" },
            { label: "Groundwater", value: 2, display: "under 2%" },
            { label: "Rivers and lakes", value: 0, display: "tiny" },
          ],
        },
      },
      {
        chapter: "Recap",
        doodle: "star",
        narration: "Let's recap, from memory. {0}The sun powers evaporation. {1}Cooling vapour condenses into clouds. {2}Heavy droplets fall as precipitation. {3}And water collects, ready to go round again.",
        block: { type: "points", heading: "Remember", points: ["The sun powers evaporation", "Cooling vapour makes clouds", "Heavy droplets fall", "Water collects, then repeats"] },
      },
    ],
    quiz: [
      { q: "What gives water the energy to evaporate?", answer: "Heat, mostly from the sun, turns liquid water into water vapour.", keywords: ["heat", "sun", "energy", "warm"] },
      { q: "What happens to water vapour as it rises and cools?", answer: "It condenses into tiny droplets, which form clouds.", keywords: ["condens", "droplet", "cloud", "liquid"] },
      { q: "Where is most of Earth's water?", answer: "In the oceans: about ninety seven percent of it, and it's salty.", keywords: ["ocean", "sea", "salt"] },
    ],
  },
  adult: {
    title: "The water cycle, properly",
    summary: "The physics behind evaporation and rain, where the water sits, and why it matters for weather and supply.",
    scenes: [
      {
        chapter: "A closed loop",
        doodle: "globe",
        narration: "Earth gains and loses almost no water. {0}So every glass you drink has been through the cycle countless times. {1}What changes is where the water is, and that's what drives weather.",
        block: { type: "title", title: "A closed loop", subtitle: "Same water, constantly moving" },
      },
      {
        chapter: "Four stages",
        doodle: "sun",
        narration:
          "Here's the loop. {0}Solar energy evaporates surface water, and plants add more through transpiration. {1}Rising air cools, and vapour condenses on tiny particles like dust and salt. {2}Droplets grow until they fall as precipitation. {3}Water then collects as runoff, in oceans, or soaks in as groundwater.",
        block: { type: "cycle", heading: "The water cycle", stages: ["Evaporation", "Condensation", "Precipitation", "Collection"] },
      },
      {
        chapter: "Latent heat",
        doodle: "cloud",
        narration:
          "Evaporation does something subtle. {0}It absorbs a lot of energy, called latent heat. {1}That energy is released again when vapour condenses in a cloud. {2}It's the fuel behind thunderstorms and hurricanes.",
        block: { type: "term", term: "Latent heat", definition: "Energy absorbed when water evaporates, and released when it condenses", example: "condensation releasing the energy that powers a thunderstorm" },
      },
      {
        chapter: "Making rain",
        narration:
          "Clouds don't fall because their droplets are tiny. {0}A cloud droplet is around two hundredths of a millimetre, held up by rising air. {1}Through collisions, droplets merge into raindrops about a hundred times wider, and they fall.",
        block: {
          type: "compare",
          heading: "Droplet to raindrop",
          left: { label: "Cloud droplet", points: ["About 0.02 mm", "Kept aloft by updrafts"] },
          right: { label: "Raindrop", points: ["About 2 mm", "Falls at several m/s"] },
        },
      },
      {
        chapter: "The fresh water problem",
        doodle: "drop",
        narration:
          "Now the part that matters for supply. {0}About ninety seven percent of Earth's water is ocean. {1}Most fresh water is locked in ice, {2}and much of the rest is underground. {3}Rivers and lakes, which we rely on most, are a tiny sliver.",
        block: {
          type: "bars",
          heading: "Where Earth's water is",
          bars: [
            { label: "Oceans", value: 97, display: "97%" },
            { label: "Ice and glaciers", value: 2, display: "~2%" },
            { label: "Groundwater", value: 2, display: "<2%" },
            { label: "Rivers and lakes", value: 0, display: "<0.01%" },
          ],
        },
      },
      {
        chapter: "Recap",
        doodle: "book",
        narration: "To recap. {0}The sun drives evaporation and transpiration. {1}Condensation releases latent heat and builds clouds. {2}Droplets merge until they fall. {3}And usable fresh water is a very small share of the total.",
        block: { type: "points", heading: "Key ideas", points: ["Sun drives evaporation", "Condensing releases latent heat", "Droplets merge, then fall", "Usable fresh water is scarce"] },
      },
    ],
    quiz: [
      { q: "What is latent heat, in the water cycle?", answer: "Energy absorbed when water evaporates, then released when vapour condenses, for example in storm clouds.", keywords: ["energy", "absorb", "release", "condens", "evapor"] },
      { q: "Why don't cloud droplets fall straight away?", answer: "They are tiny, about two hundredths of a millimetre, so rising air holds them up until they merge into raindrops.", keywords: ["tiny", "small", "updraft", "rising air", "light"] },
      { q: "Where is most of Earth's fresh water?", answer: "Frozen in ice and glaciers, with much of the rest underground.", keywords: ["ice", "glacier", "frozen", "underground", "groundwater"] },
    ],
  },
};

export default lessons;
