// Kokoro: the free, local voice engine Sentinel uses (voice af_heart, a warm American woman).
// Runs on the CPU through kokoro-js in a small pool of processes; the model (~90 MB, q8) downloads once on first use.
// Kokoro doesn't report word timings, so we estimate them from where speech starts and ends in the
// audio, spread over the words by length and punctuation. Close enough to keep the board in step.

import path from "node:path";
import type { ChildProcess } from "node:child_process";

// The model runs in separate processes (scripts/kokoro-worker.mjs), so the server keeps answering pages
// and two sentences can be voiced at once. KOKORO_PROCESSES sets the pool size (2 suits 4 cores).
type Job = { res: (v: { samples: Float32Array; rate: number }) => void; rej: (e: Error) => void };
type Proc = { child: ChildProcess; pending: Map<number, Job> };
const pool: Proc[] = [];
let seq = 0;
const size = () => Math.max(1, Math.min(4, Number(process.env.KOKORO_PROCESSES) || 2));

function spawnProc(): Proc {
  // looked up at runtime: the bundler rewrites static process-spawning code into something that breaks here
  const { fork } = process.getBuiltinModule("node:child_process") as typeof import("node:child_process");
  const file = [process.cwd(), "scripts", "kokoro-worker.mjs"].join(path.sep);
  // "advanced" keeps the Float32Array of samples intact on the way back
  const child = fork(file, [], { serialization: "advanced", stdio: ["ignore", "inherit", "inherit", "ipc"] });
  const proc: Proc = { child, pending: new Map() };
  child.on("message", (m: { id?: number; samples?: Float32Array; rate?: number; error?: string }) => {
    if (m.id === undefined) return;
    const job = proc.pending.get(m.id);
    if (!job) return;
    proc.pending.delete(m.id);
    if (m.error) job.rej(new Error(m.error));
    else job.res({ samples: m.samples!, rate: m.rate! });
  });
  const fail = (e: Error) => {
    proc.pending.forEach((j) => j.rej(e));
    proc.pending.clear();
    const i = pool.indexOf(proc);
    if (i >= 0) pool.splice(i, 1);
  };
  child.on("error", fail);
  child.on("exit", (code) => fail(new Error(`Kokoro process exited (${code})`)));
  return proc;
}

/** The process with the shortest queue; start another while the pool isn't full. */
function pick(): Proc {
  const idle = pool.find((p) => p.pending.size === 0);
  if (idle) return idle;
  if (pool.length < size()) {
    const p = spawnProc();
    pool.push(p);
    return p;
  }
  return pool.reduce((a, b) => (b.pending.size < a.pending.size ? b : a));
}

function generate(text: string, voice: string) {
  return new Promise<{ samples: Float32Array; rate: number }>((res, rej) => {
    const id = ++seq;
    const p = pick();
    p.pending.set(id, { res, rej });
    p.child.send({ id, text, voice });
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
