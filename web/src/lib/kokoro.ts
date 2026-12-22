// Kokoro: the free, local voice engine Sentinel uses (voice af_heart, a warm American woman).
// Runs on the CPU through kokoro-js in a worker thread; the model (~90 MB, q8) downloads once on first use.
// Kokoro doesn't report word timings, so we estimate them from where speech starts and ends in the
// audio, spread over the words by length and punctuation. Close enough to keep the board in step.

import path from "node:path";
import type { Worker } from "node:worker_threads";

// The model runs in a worker thread (scripts/kokoro-worker.mjs), so the server keeps answering pages.
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { res: (v: { samples: Float32Array; rate: number }) => void; rej: (e: Error) => void }>();

function getWorker() {
  if (worker) return worker;
  // looked up at runtime: the bundler rewrites a static `new Worker(...)` into code that breaks here
  const { Worker: W } = process.getBuiltinModule("node:worker_threads") as typeof import("node:worker_threads");
  const file = [process.cwd(), "scripts", "kokoro-worker.mjs"].join(path.sep);
  worker = new W(file);
  worker.on("message", (m: { id: number; samples?: Float32Array; rate?: number; error?: string }) => {
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.error) p.rej(new Error(m.error));
    else p.res({ samples: m.samples!, rate: m.rate! });
  });
  worker.on("error", (e) => {
    pending.forEach((p) => p.rej(e));
    pending.clear();
    worker = null;
  });
  return worker;
}

function generate(text: string, voice: string) {
  return new Promise<{ samples: Float32Array; rate: number }>((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    getWorker().postMessage({ id, text, voice });
  });
}

export const KOKORO_VOICES: Record<string, string> = {
  heart: "af_heart", // warm, friendly (Sentinel's voice)
  bella: "af_bella", // bright, expressive
  emma: "bf_emma", // British, calm
};

function wav(samples: Float32Array, rate: number) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(Math.max(-1, Math.min(1, samples[i])) * 32767, 44 + i * 2);
  return buf;
}

/** Per-character start times (seconds) for `text`, estimated across the spoken part of the audio. */
function estimateStarts(text: string, samples: Float32Array, rate: number) {
  const th = 0.02;
  let a = 0, b = samples.length - 1;
  while (a < b && Math.abs(samples[a]) < th) a++;
  while (b > a && Math.abs(samples[b]) < th) b--;
  const t0 = a / rate, t1 = b / rate;
  const words = [...text.matchAll(/\S+/g)];
  const weight = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 1.6 + (/[.!?]$/.test(w) ? 3 : /[,;:]$/.test(w) ? 2 : 0);
  const total = words.reduce((s, m) => s + weight(m[0]), 0) || 1;
  const starts = new Array<number>(text.length).fill(t0);
  let acc = 0;
  for (const m of words) {
    const w = m[0], ws = t0 + ((t1 - t0) * acc) / total, wlen = ((t1 - t0) * (w.length + 1.6)) / total;
    for (let k = 0; k < w.length; k++) starts[m.index! + k] = ws + (wlen * k) / Math.max(1, w.length);
    acc += weight(w);
  }
  // spaces take the time of the next word
  for (let i = text.length - 2; i >= 0; i--) if (/\s/.test(text[i])) starts[i] = starts[i + 1];
  return starts;
}

export async function kokoroSpeak(text: string, voice: string) {
  const { samples, rate } = await generate(text, KOKORO_VOICES[voice] ?? "af_heart");
  return {
    audio: wav(samples, rate).toString("base64"),
    mime: "audio/wav",
    starts: estimateStarts(text, samples, rate),
  };
}
