// Sage's voice: see src/lib/tts.ts for the engines (ElevenLabs, then Kokoro) and caching.
import { synthesize, voiceInfo, type Body } from "@/lib/tts";

export async function GET() {
  return Response.json(await voiceInfo());
}

export async function POST(req: Request) {
  return synthesize((await req.json().catch(() => ({}))) as Body);
}
