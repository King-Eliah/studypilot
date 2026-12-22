# 03 — Architecture & Tech Stack

Goal: **ship a polished demo fast** with a small team. Pick boring, well-documented tools.

## Stack (in use)

| Layer | Choice | Why |
|---|---|---|
| Frontend + backend | **Next.js 16 (App Router) + TypeScript**, in `web/` | One repo, API routes built in, easy deploy |
| Styling | **Tailwind CSS 4** + a small set of design tokens in `globals.css` | Fast, consistent |
| The teacher (Sage) | **three.js** particle shader (a sphere of "chalk dust" with eyes) | Same idea as Sentinel's orb: a living presence that reacts to the voice |
| The board | **SVG + GSAP + rough.js**: chalk strokes, handwriting reveal, a flying chalk nib, falling dust | Lessons are *drawn live in time with the narration*, not pre-rendered video |
| Sage's voice | **ElevenLabs** (with character timestamps) when a key with credits is set; otherwise **Kokoro `af_heart`** (Sentinel's local engine, free); browser speech as last resort | Human-sounding voice; exact word timing keeps the board in sync |
| AI brain (tutor, lesson scripts, quizzes, grading) | **Claude API** via `@anthropic-ai/sdk` | Socratic tutoring + structured outputs (next phase) |
| Spaced repetition | **`ts-fsrs`** | Open-source FSRS scheduler (next phase) |
| Auth + DB | **Supabase** (next phase; `localStorage` until then) | Free tier; auth + Postgres |
| Hosting | Vercel | Free tier, deploys from GitHub |

> Change from the first plan: we dropped Remotion. A "guide video" is a lesson script (narration + timed board actions) played live by our own board engine, so it can be personalised per student and interrupted with questions.

---|---|---|
| Frontend + backend | **Next.js (App Router) + TypeScript** | One repo, API routes built in, easy deploy |
| UI | Tailwind CSS + shadcn/ui | Fast, good-looking defaults |
| Auth + DB + storage | **Supabase** (Postgres, Auth, Storage) | Free tier; auth and file uploads out of the box |
| AI (tutor, scripts, quizzes, grading) | **Claude API** via `@anthropic-ai/sdk`, model `claude-opus-5-5` | Strong reasoning for Socratic tutoring; structured outputs for JSON (scripts, quizzes) |
| Spaced repetition | **`ts-fsrs`** | Open-source FSRS scheduler in TypeScript |
| Guide videos | **Remotion** (`@remotion/player`) | Video *is* React. AI writes a scene JSON → Player renders it live in the browser, so there's no render server needed for the demo |
| Narration (TTS) | Start with the browser **Web Speech API** (free); upgrade to a TTS API for nicer voices if budget allows | Keep the demo working even with no TTS budget |
| Hosting | Vercel (app) + Supabase (data) | Free tiers, one-click deploys from GitHub |

> **Remotion licensing:** free for individuals and small teams. Check the current license terms at remotion.dev before submission.

---

## System overview

```
┌──────────────────────── Next.js app ─────────────────────────┐
│                                                              │
│  Pages: /onboarding  /learn/how-to-study  /plan              │
│         /study/[topic]  /tutor  /review  /dashboard          │
│                                                              │
│  API routes:                                                 │
│   POST /api/tutor/chat        → Claude (streaming, Socratic) │
│   POST /api/lesson/generate   → Claude → LessonScript JSON   │
│   POST /api/quiz/generate     → Claude → Question[] JSON     │
│   POST /api/quiz/grade        → Claude → {score, feedback}   │
│   POST /api/plan/generate     → deterministic + Claude       │
│   POST /api/review/answer     → ts-fsrs update               │
└───────────────┬──────────────────────────────┬───────────────┘
                │                              │
        Supabase (Postgres, Auth,        Anthropic API
        Storage for uploaded notes)
```

## The video pipeline (the "wow" feature)

Instead of generating real MP4s with expensive video-AI APIs, we generate **structured scene data** and render it with React:

```
Topic + student profile
      │
      ▼
Claude (structured output) ──► LessonScript JSON
      │                         { title, chapters: [ { scenes: [
      │                             { type: "title" | "bullet" | "diagram" | "quiz" | "example",
      │                               onScreen: "short key phrase",
      │                               narration: "spoken text",
      │                               durationSec } ] } ] }
      ▼
TTS for each scene's narration (Web Speech API or TTS API → audio + duration)
      ▼
<Player component={LessonVideo} inputProps={script} />   ← Remotion, in browser
      ▼
(stretch) server render to MP4 for sharing
```

Why this approach:
- Cheap and fast (text generation only), and works on any device.
- We control the visual quality (our templates) and follow Mayer's principles by design.
- The script is editable and regenerable per student: their name, their exam, examples from their interests.
- Video #1 ("How to Study") uses the **same pipeline** with a script **we wrote by hand** from the research doc, so the most important video is accurate.

## Data model (first pass)

```
profiles      id, name, school_level, weekly_hours, created_at
subjects      id, user_id, name, exam_date
topics        id, subject_id, title, order, mastery (0–1)
lessons       id, topic_id, script_json, created_at
cards         id, user_id, topic_id, front, back, fsrs_state_json, due_at
reviews       id, card_id, rating, reviewed_at
quiz_attempts id, user_id, topic_id, question, answer, score, feedback, created_at
chat_threads  id, user_id, topic_id, created_at
chat_messages id, thread_id, role, content, created_at
plan_blocks   id, user_id, date, kind (new|review|mixed), topic_id, minutes, done
uploads       id, user_id, storage_path, extracted_text
```

## AI design notes
- **Model:** `claude-opus-5-5` for everything at first. Keep the model ID in one config constant so it's easy to change. Set `output_config.effort` per route (`low` for chat replies and grading, `high` for lesson-script generation).
- **Streaming** for tutor chat so replies appear as they're written.
- **Structured outputs** (`output_config.format` with a JSON schema) for lesson scripts, quizzes and grading. No fragile JSON parsing.
- **Prompt caching** on the tutor system prompt + uploaded notes (big cost saver for long chats).
- **Grounding:** pass the student's uploaded notes and lesson script into the tutor context, so the tutor teaches *their* material.
- **Safety:** handle `stop_reason: "refusal"`; add the server-side fallback option per the Claude API docs.
- **Credentials:** run `ant auth login` locally (or set `ANTHROPIC_API_KEY`); never commit keys. Use `.env.local`.

## Repo layout (target)

```
/app            Next.js routes (pages + /api)
/components     UI components (shadcn)
/video          Remotion compositions: LessonVideo, scene templates
/lib            claude.ts, prompts/, fsrs.ts, planner.ts, supabase.ts
/content        Hand-written scripts (Video #1), demo subject content
/docs           Research, product, architecture, plan (this folder)
```
