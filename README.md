# StudyPilot (working name)

**An AI personal tutor that first teaches students *how* to learn, then teaches them *what* to learn, using methods that are proven to work.**

Built for the [hackathon name] education track.

## The idea in 30 seconds
- Most students study with methods research rates as low-utility: rereading, highlighting and cramming.
- One-on-one tutoring is the most effective teaching we know of, but most students can't afford it.
- Plain AI chatbots that just give answers can **hurt** exam results (−17% in a 2025 PNAS field study).
- **StudyPilot** gives every student a Socratic AI tutor, short AI-generated guide videos, active-recall quizzes and a spaced-review plan. It starts with a personalized video on *how to actually study*.

## Docs
| Doc | What's inside |
|---|---|
| [01 — Research](docs/01-research.md) | The learning science we build on, with citations, and myths we avoid |
| [02 — Product](docs/02-product.md) | User journey, MVP vs stretch features, tutor rules, Video #1 script outline, pitch |
| [03 — Architecture](docs/03-architecture.md) | Tech stack, video pipeline, data model, AI design |
| [04 — Plan](docs/04-plan.md) | Day-by-day schedule from 22 Dec to submission |

## Tech stack
| Part | Built with |
|---|---|
| App | Next.js 16 (App Router), TypeScript, Tailwind CSS 4 (in `web/`) |
| Sage, the teacher | three.js particle shader |
| The chalkboard | SVG, GSAP, rough.js |
| Sage's voice | ElevenLabs (when a key with credits is set), else Kokoro `af_heart` (local, free), else the browser voice |
| AI brain (next) | Claude API: Socratic tutor, lesson scripts, quiz grading |
| Coming next | Supabase (accounts, progress), ts-fsrs (spaced reviews) |

## Getting started
```bash
cd web
npm install --include=dev        # include dev tools even if NODE_ENV=production is set globally
cp .env.example .env.local       # then add your keys (all optional)
npm run dev                      # http://localhost:3000/lesson
```
Keys go in `web/.env.local`, which is never committed.

## Team
- _Name_: Frontend / UI
- _Name_: Backend / AI
- _Name_: Content / Research / Pitch
