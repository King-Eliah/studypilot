// Sage's voice: ElevenLabs text-to-speech with character timestamps, so the board and captions can
// follow the exact moment each word is spoken. Every clip is cached on disk by its text, so each
// sentence costs credits once; a character budget caps spending (ELEVENLABS_CHAR_BUDGET).

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

// Premade ElevenLabs voices (available on every plan). Sage defaults to a warm, reassuring woman.
const VOICES: Record<string, string> = {
  sarah: "EXAVITQu4vr4xnSDxMaL", // mature, reassuring, warm
  jessica: "cgSgspJ2msm6clMCkdW9", // bright, warm, younger
  matilda: "XrExE9yKIg1WjnnlVkGX", // knowledgeable, friendly
};
const DEFAULT_VOICE = process.env.ELEVENLABS_VOICE ?? "sarah";
const MODEL = process.env.ELEVENLABS_MODEL ?? "eleven_multilingual_v2";

const cacheDir = () =>
  process.env.VERCEL ? path.join(os.tmpdir(), "tts-cache") : path.join(process.cwd(), ".tts-cache");

async function readUsage(): Promise<number> {
  try {
    return JSON.parse(await fs.readFile(path.join(cacheDir(), "usage.json"), "utf8")).chars ?? 0;
  } catch {
    return 0;
  }
}

export async function GET() {
  return Response.json({
    enabled: Boolean(process.env.ELEVENLABS_API_KEY),
    voices: Object.keys(VOICES),
    voice: DEFAULT_VOICE,
  });
}

type Body = { text?: string; voice?: string; previous?: string; next?: string };

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return Response.json({ error: "Voice is off: add ELEVENLABS_API_KEY to web/.env.local." }, { status: 501 });

  const body = (await req.json().catch(() => ({}))) as Body;
  const text = (body.text ?? "").trim();
  if (!text || text.length > 600) return Response.json({ error: "Send one sentence of 1 to 600 characters." }, { status: 400 });
  const voiceName = body.voice && VOICES[body.voice] ? body.voice : DEFAULT_VOICE;
  const voiceId = VOICES[voiceName] ?? VOICES.sarah;

  const hash = createHash("sha256")
    .update([MODEL, voiceId, text, body.previous ?? "", body.next ?? ""].join("\u0000"))
    .digest("hex")
    .slice(0, 24);
  const dir = cacheDir();
  const file = path.join(dir, `${hash}.json`);
  try {
    return new Response(await fs.readFile(file, "utf8"), { headers: { "content-type": "application/json", "x-tts-cache": "hit" } });
  } catch {}

  const budget = Number(process.env.ELEVENLABS_CHAR_BUDGET ?? 25000);
  const used = await readUsage();
  if (used + text.length > budget) {
    return Response.json({ error: `Voice budget reached (${used} of ${budget} characters). Raise ELEVENLABS_CHAR_BUDGET to continue.` }, { status: 429 });
  }

  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      text,
      model_id: MODEL,
      previous_text: body.previous || undefined,
      next_text: body.next || undefined,
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    }),
  });
  if (!r.ok) {
    const detail = await r.text().catch(() => "");
    return Response.json({ error: `ElevenLabs returned ${r.status}.`, detail: detail.slice(0, 400) }, { status: 502 });
  }
  const data = (await r.json()) as {
    audio_base64: string;
    alignment?: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
  };
  const out = JSON.stringify({
    text,
    voice: voiceName,
    audio: data.audio_base64,
    starts: data.alignment?.character_start_times_seconds ?? [],
    ends: data.alignment?.character_end_times_seconds ?? [],
  });

  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(file, out);
  await fs.writeFile(path.join(dir, "usage.json"), JSON.stringify({ chars: used + text.length }));
  return new Response(out, { headers: { "content-type": "application/json", "x-tts-cache": "miss" } });
}
