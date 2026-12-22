// Speaks one sentence at a time with the browser's speech synthesis and reports which word is being
// said. Uses word-boundary events when the voice sends them, and a timing estimate when it doesn't
// (many voices don't). With sound off it runs on the estimate alone, so captions and the board still
// play. One sentence per utterance also avoids Chrome cutting off long utterances.

export type VoiceOption = { id: string; label: string };

const synth = () => (typeof window !== "undefined" ? window.speechSynthesis : undefined);

export function listVoices(): SpeechSynthesisVoice[] {
  return (synth()?.getVoices() ?? []).filter((v) => /^en(-|_|$)/i.test(v.lang));
}

/** The most natural-sounding English voice available. */
export function pickVoice(voices: SpeechSynthesisVoice[], preferred?: string | null) {
  if (preferred) {
    const hit = voices.find((v) => v.voiceURI === preferred);
    if (hit) return hit;
  }
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    if (/natural|neural/i.test(v.name)) s += 10;
    if (/aria|jenny|sonia|libby|ava|emma|andrew|brian/i.test(v.name)) s += 4;
    if (/google uk english female/i.test(v.name)) s += 6;
    if (/google us english/i.test(v.name)) s += 5;
    if (/samantha|serena|daniel|karen|moira/i.test(v.name)) s += 4;
    if (/en-gb/i.test(v.lang)) s += 1;
    if (/zira|david|mark/i.test(v.name)) s -= 2;
    return s;
  };
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}

export function estimateWordMs(word: string, rate: number) {
  const base = 250 + word.replace(/[^\w]/g, "").length * 42;
  const pause = /[.!?]$/.test(word) ? 320 : /[,;:]$/.test(word) ? 170 : 0;
  return (base + pause) / rate;
}

type SpeakOpts = {
  text: string;
  words: string[]; // words of this sentence, in order
  voice?: SpeechSynthesisVoice;
  rate: number;
  muted: boolean;
  onWord: (i: number) => void; // index within this sentence
  onEnd: () => void;
};

/** Speak one sentence. Returns a cancel function. */
export function speakSentence(o: SpeakOpts): () => void {
  let cancelled = false;
  let current = -1;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let boundaryWorks = false;
  let ended = false;
  let synthDone = o.muted;
  let estimateDone = false;

  const advance = (i: number) => {
    if (cancelled || i <= current) return;
    for (let k = current + 1; k <= Math.min(i, o.words.length - 1); k++) o.onWord(k);
    current = Math.min(i, o.words.length - 1);
  };
  const finish = () => {
    if (ended || cancelled) return;
    ended = true;
    advance(o.words.length - 1);
    o.onEnd();
  };
  const maybeFinish = () => {
    if (synthDone && (estimateDone || boundaryWorks)) finish();
  };

  // timing estimate: drives words when there are no boundary events, and the whole sentence when muted
  const step = (i: number) => {
    if (cancelled || boundaryWorks) return;
    if (i >= o.words.length) {
      estimateDone = true;
      // muted: done. speaking: wait for the voice, but not forever
      if (o.muted) finish();
      else timer = setTimeout(() => { synthDone = true; maybeFinish(); }, 2500);
      return;
    }
    advance(i);
    timer = setTimeout(() => step(i + 1), estimateWordMs(o.words[i], o.rate));
  };

  const s = synth();
  if (!o.muted && s) {
    const u = new SpeechSynthesisUtterance(o.text);
    if (o.voice) u.voice = o.voice;
    u.rate = o.rate;
    u.pitch = 1.02;
    // word starts in the utterance text
    const starts: number[] = [];
    let pos = 0;
    for (const w of o.words) {
      const at = o.text.indexOf(w, pos);
      starts.push(at === -1 ? pos : at);
      pos = (at === -1 ? pos : at) + w.length;
    }
    u.onboundary = (e) => {
      if (e.name && e.name !== "word") return;
      boundaryWorks = true;
      if (timer) clearTimeout(timer);
      let i = 0;
      while (i + 1 < starts.length && starts[i + 1] <= e.charIndex) i++;
      advance(i);
    };
    u.onstart = () => { if (!boundaryWorks) step(0); };
    u.onend = () => { synthDone = true; if (!estimateDone && !boundaryWorks) { estimateDone = true; } maybeFinish(); };
    u.onerror = () => { synthDone = true; estimateDone = true; maybeFinish(); };
    (window as unknown as { __u?: SpeechSynthesisUtterance }).__u = u; // keep a reference (Chrome GC bug)
    s.speak(u);
    // if the voice never starts (blocked, no voices), fall back to the estimate
    timer = setTimeout(() => { if (current === -1 && !boundaryWorks) step(0); }, 1200);
  } else {
    step(0);
  }

  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
    if (!o.muted) synth()?.cancel();
  };
}

export function stopSpeech() {
  synth()?.cancel();
}
