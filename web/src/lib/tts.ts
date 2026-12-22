// Sage's voice. Two engines, best first:
//   1. ElevenLabs, when a key is set and the account has credits. Gives exact character timings.
//   2. Kokoro (af_heart), Sentinel's free local engine. Timings are estimated from the audio.
// Every clip is cached on disk by engine, voice and text, so each sentence is generated once.
// A character budget caps ElevenLabs spending (ELEVENLABS_CHAR_BUDGET).

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { KOKORO_VOICES, kokoroSpeak } from "./kokoro";

// Premade ElevenLabs voices (available on every plan). Sage defaults to a warm, reassuring woman.
const ELEVEN_VOICES: Record<string, string> = {
  sarah: "EXAVITQu4vr4xnSDxMaL",
  jessica: "cgSgspJ2msm6clMCkdW9",
  matilda: "XrExE9yKIg1WjnnlVkGX",
};
const ELEVEN_MODEL = process.env.ELEVENLABS_MODEL ?? "eleven_multilingual_v2";

type Engine = "elevenlabs" | "kokoro";
const VOICES: Record<Engine, string[]> = { elevenlabs: Object.keys(ELEVEN_VOICES), kokoro: Object.keys(KOKORO_VOICES) };
const DEFAULT: Record<Engine, string> = { elevenlabs: process.env.ELEVENLABS_VOICE ?? "sarah", kokoro: "heart" };

const cacheDir = () =>
  process.env.VERCEL ? path.join(os.tmpdir(), "tts-cache") : path.join(process.cwd(), ".tts-cache");

async function readUsage(): Promise<number> {
  try {
    return JSON.parse(await fs.readFile(path.join(cacheDir(), "usage.json"), "utf8")).chars ?? 0;
  } catch {
    return 0;
  }
}

// Does the ElevenLabs account have credits left? Checked at most every 5 minutes.
let elevenCheck: { at: number; ok: boolean } | null = null;
async function elevenOk(): Promise<boolean> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return false;
  if (elevenCheck && Date.now() - elevenCheck.at < 5 * 60_000) return elevenCheck.ok;
  let ok = false;
  try {
    const r = await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": key } });
    if (r.ok) {
      const s = (await r.json()) as { character_count: number; character_limit: number };
      ok = s.character_limit - s.character_count > 500;
    }
  } catch {}
  elevenCheck = { at: Date.now(), ok };
  return ok;
}

async function engine(): Promise<Engine> {
  if (process.env.TTS_ENGINE === "kokoro") return "kokoro";
  return (await elevenOk()) ? "elevenlabs" : "kokoro";
}

export async function voiceInfo() {
  const e = await engine();
  return { enabled: true, engine: e, voices: VOICES[e], voice: DEFAULT[e] };
}

const making = new Map<string, Promise<string>>();

export type Body = { text?: string; voice?: string; previous?: string; next?: string };

/** One sentence of speech as JSON { text, engine, voice, mime, audio (base64), starts[] }, from cache when possible. */
export async function synthesize(body: Body): Promise<Response> {
  const text = (body.text ?? "").trim();
  if (!text || text.length > 600) return Response.json({ error: "Send one sentence of 1 to 600 characters." }, { status: 400 });

  let e = await engine();
  if (e === "elevenlabs") {
    const budget = Number(process.env.ELEVENLABS_CHAR_BUDGET ?? 25000);
    if ((await readUsage()) + text.length > budget) e = "kokoro";
  }
  const voice = VOICES[e].includes(body.voice ?? "") ? body.voice! : DEFAULT[e];

  const hash = createHash("sha256")
    .update([e, e === "elevenlabs" ? ELEVEN_MODEL : "kokoro-q8", voice, text, e === "elevenlabs" ? body.previous ?? "" : "", e === "elevenlabs" ? body.next ?? "" : ""].join("\u0000"))
    .digest("hex")
    .slice(0, 24);
  const dir = cacheDir();
  const file = path.join(dir, `${hash}.json`);
  try {
    return new Response(await fs.readFile(file, "utf8"), { headers: { "content-type": "application/json", "x-tts-cache": "hit" } });
  } catch {}

  let out: string;
  if (e === "elevenlabs") {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_VOICES[voice]}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY!, "content-type": "application/json" },
      body: JSON.stringify({
        text,
        model_id: ELEVEN_MODEL,
        previous_text: body.previous || undefined,
        next_text: body.next || undefined,
        voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
      }),
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => "");
      // out of credits: stop using ElevenLabs and answer with Kokoro instead
      if (/quota_exceeded/.test(detail)) {
        elevenCheck = { at: Date.now(), ok: false };
        return synthesize(body);
      }
      return Response.json({ error: `ElevenLabs returned ${r.status}.`, detail: detail.slice(0, 300) }, { status: 502 });
    }
    const data = (await r.json()) as { audio_base64: string; alignment?: { character_start_times_seconds: number[] } };
    out = JSON.stringify({ text, engine: e, voice, mime: "audio/mpeg", audio: data.audio_base64, starts: data.alignment?.character_start_times_seconds ?? [] });
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "usage.json"), JSON.stringify({ chars: (await readUsage()) + text.length }));
  } else {
    // the same sentence may be asked for twice at once (a warm-up and the player): make it once
    let job = making.get(hash);
    if (!job) {
      job = kokoroSpeak(text, voice).then((k) => JSON.stringify({ text, engine: e, voice, ...k }));
      making.set(hash, job);
      job.finally(() => making.delete(hash)).catch(() => {});
    }
    try {
      out = await job;
    } catch (err) {
      return Response.json({ error: "The local voice engine couldn't start.", detail: String(err).slice(0, 300) }, { status: 503 });
    }
  }

  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(file, out);
  return new Response(out, { headers: { "content-type": "application/json", "x-tts-cache": "miss" } });
}
