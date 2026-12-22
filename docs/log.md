# Daily log

## Tue 22 Dec 2026
**Done**
- Research, product spec, architecture and day-by-day plan written (`docs/`)
- Public repo created: https://github.com/King-Eliah/studypilot
- App scaffolded in `web/` (Next.js 16, TypeScript, Tailwind 4)
- Lesson 1, "How to actually study": Sage (chalk-dust teacher) narrates while a chalk nib draws on the board in sync; 7 chapters; recall quiz at the end
- Voice: ElevenLabs integration (out of credits on Sentinel's account), so Kokoro `af_heart` runs locally as the free voice; lesson is pre-voiced and cached
- Landing page with the chalk hero

- Deadline confirmed: Cosmo Hacks, **Mon 18 Jan 2027, 4:00 PM CST**. Rubric and workshop bonus added to the plan
- Library page (`/learn`): ask Sage anything, age switch (kid / teen / adult), a shelf of built-in lessons, upload slides
- Four new built-in lessons (water cycle, fractions, the heart, compound interest), each written for three ages
- Lesson blueprints + layout engine: Claude fills a typed schema, the app does the layout (`web/src/lesson/blueprint.ts`)
- Slides: PDF and .pptx read in the browser (text, pictures, speaker notes), sent to Claude with the learner's level (`/api/lesson`)
- Chalk doodles library; slides taped to the board; any lesson plays at `/lesson/<id>`
- Voice: Kokoro now runs as two processes (about twice the speed on this 4-core laptop; onnxruntime can't load twice in one process, and more threads didn't help). The player waits for Sage's own voice ("Sage is thinking") instead of switching to the browser voice, queues the whole lesson in order, drops stale requests on chapter jumps, and the server voices a new lesson as soon as Claude writes it

**Blocked**
- ElevenLabs: Sentinel's account has 0 credits. Add a key with credits to `web/.env.local` to switch Sage to ElevenLabs.
- Claude: the key copied from Sentinel is rejected by the API (401, invalid key). "Teach me anything" and slides need a valid `ANTHROPIC_API_KEY` in `web/.env.local`.
- Kokoro on this laptop takes 7–10 s per sentence, so lessons that aren't pre-voiced pause between sentences.

**Next**
- Valid Claude key, then test real generated lessons (topics and slides) and tune the prompt
- Faster voice for generated lessons (pre-voice during the "writing" screen, or run Kokoro in the browser on WebGPU)
- Decide how Sage's voice works once deployed (pre-voiced clips shipped with the app)
