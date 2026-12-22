// Sage's real voice: clips from /api/tts (ElevenLabs) with per-character timings. Plays one sentence
// at a time, reports each word as it is spoken (from the timings, not a guess), and measures loudness
// so the teacher's surface moves with the voice.

export type Clip = { text: string; url: string; starts: number[] };

const clips = new Map<string, Promise<Clip | null>>();
let ctx: AudioContext | null = null;

export async function voiceStatus(): Promise<{ enabled: boolean; voices: string[]; voice: string }> {
  try {
    const r = await fetch("/api/tts");
    return await r.json();
  } catch {
    return { enabled: false, voices: [], voice: "" };
  }
}

/** Call from a click: browsers only start audio after the person interacts. */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

// The voice is "down" for this visit once credits or the budget run out, so we stop asking.
let down: string | null = null;
const downListeners = new Set<(reason: string) => void>();
export function onVoiceDown(cb: (reason: string) => void) {
  downListeners.add(cb);
  if (down) cb(down);
  return () => { downListeners.delete(cb); };
}
function setDown(reason: string) {
  if (down) return;
  down = reason;
  downListeners.forEach((cb) => cb(reason));
}

// ElevenLabs limits how many requests run at once, so ask for at most two clips at a time.
let active = 0;
const waiting: (() => void)[] = [];
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= 2) await new Promise<void>((r) => waiting.push(r));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

export function loadClip(text: string, voice: string, previous?: string, next?: string): Promise<Clip | null> {
  if (down) return Promise.resolve(null);
  const key = [voice, text, previous ?? "", next ?? ""].join("|");
  let p = clips.get(key);
  if (!p) {
    p = slot(() =>
      down
        ? Promise.resolve(null as unknown as Response)
        : fetch("/api/tts", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text, voice, previous, next }),
          }),
    )
      .then(async (r) => {
        if (!r) return null;
        if (!r.ok) {
          const e = (await r.json().catch(() => ({}))) as { error?: string; detail?: string };
          if (/quota_exceeded/.test(e.detail ?? "")) setDown("Sage's voice is resting: the ElevenLabs account is out of credits.");
          else if (r.status === 429 && /budget/i.test(e.error ?? "")) setDown("Sage's voice is resting: the voice budget for this app is used up.");
          else if (r.status === 501) setDown("Sage's voice is off: no ElevenLabs key is set.");
          else console.warn("Sage voice:", e.error ?? r.status);
          return null;
        }
        const d = (await r.json()) as { text: string; audio: string; starts: number[] };
        const bytes = Uint8Array.from(atob(d.audio), (c) => c.charCodeAt(0));
        return { text: d.text, url: URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" })), starts: d.starts };
      })
      .catch(() => null);
    clips.set(key, p);
    // a failed clip shouldn't stay cached
    p.then((c) => { if (!c) clips.delete(key); });
  }
  return p;
}

type PlayOpts = {
  words: string[];
  rate: number;
  muted: boolean;
  onWord: (i: number) => void;
  onLevel: (level: number) => void;
  onEnd: () => void;
  onFail: () => void;
};

export function playClip(clip: Clip, o: PlayOpts): () => void {
  const audio = new Audio(clip.url);
  audio.playbackRate = o.rate;
  audio.muted = o.muted;
  let cancelled = false;
  let raf = 0;
  let current = -1;

  // when each word starts, from the character timings
  const wordTimes: number[] = [];
  let pos = 0;
  for (const w of o.words) {
    const at = clip.text.indexOf(w, pos);
    const i = at === -1 ? pos : at;
    wordTimes.push(clip.starts[Math.min(i, clip.starts.length - 1)] ?? 0);
    pos = i + w.length;
  }

  let analyser: AnalyserNode | null = null;
  let source: MediaElementAudioSourceNode | null = null;
  if (ctx && !o.muted) {
    try {
      source = ctx.createMediaElementSource(audio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      analyser.connect(ctx.destination);
    } catch {
      analyser = null;
    }
  }
  const buf = new Float32Array(512);

  const advance = (i: number) => {
    for (let k = current + 1; k <= Math.min(i, o.words.length - 1); k++) o.onWord(k);
    current = Math.max(current, Math.min(i, o.words.length - 1));
  };
  const tick = () => {
    if (cancelled) return;
    const t = audio.currentTime;
    let i = current;
    while (i + 1 < wordTimes.length && wordTimes[i + 1] <= t + 0.03) i++;
    if (i > current) advance(i);
    if (analyser) {
      analyser.getFloatTimeDomainData(buf);
      let s = 0;
      for (let k = 0; k < buf.length; k++) s += buf[k] * buf[k];
      o.onLevel(Math.min(1, Math.sqrt(s / buf.length) * 5.5));
    }
    raf = requestAnimationFrame(tick);
  };

  audio.onended = () => {
    if (cancelled) return;
    cancelled = true;
    cancelAnimationFrame(raf);
    advance(o.words.length - 1);
    source?.disconnect();
    o.onEnd();
  };
  audio
    .play()
    .then(() => { raf = requestAnimationFrame(tick); })
    .catch(() => {
      if (!cancelled) { cancelled = true; o.onFail(); }
    });

  return () => {
    cancelled = true;
    cancelAnimationFrame(raf);
    audio.pause();
    source?.disconnect();
  };
}
