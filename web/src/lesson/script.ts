// Turns narration with {cue} markers into words, sentences and cue positions.

export type Word = { text: string; start: number; end: number; sentence: number };
export type Sentence = { text: string; start: number; firstWord: number; lastWord: number };
export type ParsedScene = {
  text: string;
  words: Word[];
  sentences: Sentence[];
  /** cue name -> index of the word it fires on (words.length means "after the last word") */
  cueAt: { name: string; word: number }[];
};

export function parseNarration(narration: string): ParsedScene {
  const marks: { name: string; at: number }[] = [];
  let text = "";
  const re = /\{(\w+)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(narration))) {
    text += narration.slice(last, m.index);
    marks.push({ name: m[1], at: text.length });
    last = m.index + m[0].length;
  }
  text += narration.slice(last);

  const sentences: Sentence[] = [];
  const sRe = /[^.!?]+[.!?]*["')]?\s*/g;
  let sm: RegExpExecArray | null;
  while ((sm = sRe.exec(text))) {
    if (!sm[0].trim()) continue;
    const lead = sm[0].length - sm[0].trimStart().length;
    sentences.push({ text: sm[0].trim(), start: sm.index + lead, firstWord: 0, lastWord: 0 });
  }

  const words: Word[] = [];
  const wRe = /\S+/g;
  let wm: RegExpExecArray | null;
  while ((wm = wRe.exec(text))) {
    let s = 0;
    for (let i = 0; i < sentences.length; i++) if (sentences[i].start <= wm.index) s = i;
    words.push({ text: wm[0], start: wm.index, end: wm.index + wm[0].length, sentence: s });
  }
  sentences.forEach((s, i) => {
    s.firstWord = words.findIndex((w) => w.sentence === i);
    s.lastWord = words.length - 1 - [...words].reverse().findIndex((w) => w.sentence === i);
  });

  const cueAt = marks.map(({ name, at }) => {
    const idx = words.findIndex((w) => w.start >= at);
    return { name, word: idx === -1 ? words.length : idx };
  });
  return { text, words, sentences, cueAt };
}
