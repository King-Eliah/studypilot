# Daily log

## Tue 22 Dec 2026
**Done**
- Research, product spec, architecture and day-by-day plan written (`docs/`)
- Public repo created: https://github.com/King-Eliah/studypilot
- App scaffolded in `web/` (Next.js 16, TypeScript, Tailwind 4)
- Lesson 1, "How to actually study": Sage (chalk-dust teacher) narrates while a chalk nib draws on the board in sync; 7 chapters; recall quiz at the end
- Voice: ElevenLabs integration (out of credits on Sentinel's account), so Kokoro `af_heart` runs locally as the free voice; lesson is pre-voiced and cached
- Landing page with the chalk hero

**Blocked**
- ElevenLabs: Sentinel's account has 0 credits. Add a key with credits to `web/.env.local` to switch Sage to ElevenLabs.

**Next**
- Confirm the deadline (4 or 19 Jan) and judging criteria
- Claude-powered "Ask Sage" tutor chat (Socratic, hint ladder) when Claude credits arrive
- Decide how Sage's voice works once deployed (pre-voiced clips shipped with the app; see architecture)
