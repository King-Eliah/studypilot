# StudyPilot

**Sage is an AI teacher who explains things the way a good teacher does: out loud, at a chalkboard, at your level.**
Pick a topic, ask for anything, or hand over your lecture slides. Sage draws the lesson live while she talks, then checks what you remember.

Built for **Cosmo Hacks 2027**, theme *Tech for Student & Community Life*.

> Demo video (2–3 min): _link coming_

## Why
- Most students were never taught how to study, and use the methods research rates lowest: rereading, highlighting, cramming ([Dunlosky et al., 2013](docs/01-research.md)).
- One-to-one tutoring is the most effective teaching we know of, but most families can't afford it.
- A chatbot that just hands out answers can make things worse: in a 2025 field study, students with plain GPT access scored 17% lower on exams once it was taken away; a tutor version that gave hints did not ([Bastani et al., PNAS 2025](docs/01-research.md)).

So Sage teaches instead of answering. The first lesson is *how to study*, built from that research.

## What it does
| | |
|---|---|
| **Lesson 1: How to actually study** | A 4-minute lesson on retrieval practice, spacing and interleaving, personalised with your name, subject and exam date. Every claim is traceable to [docs/01-research.md](docs/01-research.md). |
| **A shelf of lessons, for any age** | The water cycle, fractions, the heart, compound interest. Each one is written three times (kid, teen, adult), so the age switch changes the words and examples, not just the font size. |
| **Teach me anything** | Type a topic. Claude writes a lesson for your age: chapters, narration, what to draw, and a recall quiz. |
| **Learn from your slides** | Drop a PDF or PowerPoint (.pptx). The browser reads every page (text, pictures, speaker notes); Claude reads them and writes a lesson that pins your key slides to the board and explains them. |
| **Answer from memory** | Every lesson ends with questions you answer without looking, because pulling an idea out of memory is what makes it stick. |

## How it works
- **Sage** is a ball of chalk dust with eyes (three.js points, one custom shader). She shape-shifts: when a chapter opens, her particles fly into the drawing she is teaching (a heart, a raindrop, a pie chart) and fall back into a ball. She turns into a question mark when she asks you something and a star when you get it right. Her mouth moves with her voice and her eyes follow the chalk.
- **The whole app is one chalkboard.** Home, classes and lessons are all written on the same board; opening a class or a lesson zooms into that part of the board.
- **The board** is SVG. Strokes are roughened with rough.js and masked with a grain texture so they read as chalk; GSAP drives a chalk nib that writes each line in time with the narration.
- **Lessons are blueprints.** Claude never picks pixel positions. It fills a typed schema (Zod, enforced with structured outputs) of scenes, each with narration and one board block: points, steps, compare, cycle, term, bars, equation, timeline or slide, plus an optional chalk doodle. A layout engine (`web/src/lesson/blueprint.ts`) turns that into board actions, keeps the teacher's corner clear, and fixes any missing cue markers, so a generated lesson can't stall or overlap.
- **Voice:** ElevenLabs when a key with credits is set; otherwise Kokoro-82M (`af_heart`), an open-source voice running locally in two background processes; otherwise the browser's voice. Clips are cached on disk. Built-in lessons can be pre-voiced with `/api/tts/warm`, and a lesson Claude writes starts being voiced on the server while the learner reads its intro.
- **Privacy:** slides are read in the browser and only sent when you ask Sage to teach them. Lessons Sage writes for you are kept in your browser (IndexedDB), with no account needed.

## AI tools used (disclosure)
- **Claude Code** (Anthropic, Claude Opus 5.5) helped write the code, the research summary and the built-in lesson scripts. The scripts were checked against the sources cited in [docs/01-research.md](docs/01-research.md) and the comments at the top of each lesson file.
- **Claude API** (`claude-opus-5-5`) writes lessons at runtime for "Teach me anything" and "Learn from your slides".
- **Kokoro-82M** (open-source text-to-speech, via kokoro-js) and, optionally, **ElevenLabs** give Sage her voice.

## Run it
```bash
cd web
npm install --include=dev        # include dev tools even if NODE_ENV=production is set globally
cp .env.example .env.local       # then add keys (all optional)
npm run dev                      # http://localhost:3000
```
- `ANTHROPIC_API_KEY` turns on "Teach me anything" and slides. Without it, Lesson 1 and the shelf still work.
- `ELEVENLABS_API_KEY` is optional. Without it Sage uses Kokoro, which downloads its model (about 90 MB) on first use.
- Pre-voice the built-in lessons once: open `http://localhost:3000/api/tts/warm` (takes a while with Kokoro on a CPU; cached afterwards).

Keys go in `web/.env.local`, which is never committed.

## Docs
| Doc | What's inside |
|---|---|
| [01 Research](docs/01-research.md) | The learning science we build on, with citations, and myths we avoid |
| [02 Product](docs/02-product.md) | User journey, features, tutor rules, Lesson 1 outline, pitch |
| [03 Architecture](docs/03-architecture.md) | Stack, data model, AI design |
| [04 Plan](docs/04-plan.md) | Day-by-day schedule to the deadline |

## Team
COSMOcare
- _Name_: Frontend / UI
- _Name_: Backend / AI
- _Name_: Content / Research / Pitch
