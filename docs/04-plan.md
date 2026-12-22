# 04 — Day-by-Day Build Plan

**Today:** Tue 22 Dec 2026
**Final submission:** Tue **19 Jan 2027** *(still to be confirmed; see the note below)*
**MVP checkpoint:** Mon **4 Jan 2027**

> ⚠️ **Deadline check:** we weren't sure whether the deadline is 4 Jan or 19 Jan. This plan is built so that **a complete, demo-able MVP exists on 4 Jan.** If the deadline turns out to be 4 Jan, we submit that. If it's 19 Jan, the remaining two weeks go to polish, the video feature, real student testing and the pitch.

## Roles (rename to team members)
- **A: Frontend / UI** (Next.js pages, components, video templates)
- **B: Backend / AI** (API routes, Claude prompts, database, FSRS)
- **C: Content / Research / Pitch** (Video #1 script, demo subject content, user testing, slides, demo video)

With 2 people, merge C into A and B. Working solo, follow the order top to bottom.

Each day ends with: **push to GitHub, write a 3-line update in `docs/log.md`** (done / blocked / next).

---

## Phase 0: Foundations (Tue 22 – Thu 24 Dec)

| Day | A: Frontend | B: Backend/AI | C: Content/Pitch |
|---|---|---|---|
| **Tue 22** | Read docs; choose name + colors | Create GitHub repo, invite team; set up Supabase + Anthropic accounts | Read the research doc; **confirm the deadline and judging criteria** |
| **Wed 23** | Scaffold Next.js + Tailwind + shadcn; layout + nav; deploy to Vercel | DB schema (tables in architecture doc); Supabase auth | Write the **Video #1 script** (6 chapters) from the research doc |
| **Thu 24** | Onboarding screens (subjects, exam dates, hours) | `lib/claude.ts` wrapper; tutor system prompt v1; `/api/tutor/chat` streaming | Pick 1–2 demo subjects; outline 5 topics each |

## 🎄 Fri 25 – Sat 26 Dec: light days / rest
Optional: install Remotion, play with `@remotion/player` examples.

## Phase 1: Core loop (Sun 27 Dec – Sun 3 Jan)

| Day | A: Frontend | B: Backend/AI | C: Content/Pitch |
|---|---|---|---|
| **Sun 27** | Tutor chat UI (streaming, markdown, math rendering) | Test and tune the Socratic prompt on 10 sample questions | Write 10 "trap" test questions (students asking for direct answers) |
| **Mon 28** | Remotion `LessonVideo` composition + 4 scene templates (title, bullets, diagram, quiz) | `LessonScript` JSON schema; `/api/lesson/generate` with structured output | Turn the Video #1 script into `LessonScript` JSON by hand |
| **Tue 29** | Video player page + chapter navigation; narration via Web Speech API | `/api/quiz/generate` + `/api/quiz/grade` (free-recall grading) | Review generated lessons for accuracy; note fixes to prompts |
| **Wed 30** | Recall quiz UI (after the video and after the tutor session) | `ts-fsrs` integration: cards, `/api/review/answer`, due queue | Design the 3-question quiz at the end of Video #1 |
| **Thu 31** | Daily review screen (flashcards, rate Again/Hard/Good/Easy) | Planner: generate the weekly plan from exams + hours (spacing + mixed blocks) | Draft pitch storyline (problem → insight → demo → evidence) |
| 🎆 **Fri 1 Jan** | Rest / catch-up | Rest / catch-up | Rest / catch-up |
| **Sat 2** | Plan/calendar page; dashboard v1 (due reviews, streak, retention per topic) | Wire onboarding → diagnostic quiz → mastery estimates | Recruit 5–10 students for testing next week |
| **Sun 3** | End-to-end flow polish; empty states; mobile check | Bug bash; prompt caching; error handling | Run the full demo journey yourself; file issues |

## ✅ Mon 4 Jan: MVP CHECKPOINT
- Full journey works: **onboarding → Video #1 → plan → study session (video + tutor + recall) → review → dashboard**
- Deployed on a public URL
- README has setup steps and a screenshot
- **If the deadline is today:** record a 2–3 min demo video and submit.

---

## Phase 2: Make it impressive (Tue 5 – Sun 11 Jan)

| Day | A: Frontend | B: Backend/AI | C: Content/Pitch |
|---|---|---|---|
| **Tue 5** | Visual polish pass: Video #1 animations (forgetting curve, charts) | Upload notes/PDF → extract text → ground tutor + generate cards | First user tests (3 students): watch them use it, take notes |
| **Wed 6** | Fix UX issues from testing | Personalize lessons (name, exam countdown, interest-based examples) | Summarize testing feedback → prioritized list |
| **Thu 7** | "Retention vs time studied" visual on dashboard (illusion of fluency) | Interleaved "mixed practice" session mode | Pre/post quiz for pilot: same topic, tutor vs rereading (simple) |
| **Fri 8** | Better TTS voice (if budget) or polish Web Speech fallback | Tutor hint-ladder UI buttons ("give me a hint", "check my step") | Run pilot sessions |
| **Sat 9** | Accessibility pass (captions, contrast, keyboard) | Performance + cost check (cache hits, effort levels) | Collect pilot results |
| **Sun 10** | Stretch: voice mode OR teacher view (choose one) | Stretch support | Start the slide deck |
| **Mon 11** | Bug bash | Bug bash | Deck v1 with pilot numbers |

## Phase 3: Test, harden, tell the story (Tue 12 – Sat 16 Jan)

| Day | Focus |
|---|---|
| **Tue 12** | Second round of user tests on the polished build |
| **Wed 13** | Fix the top 5 issues; no new features from here on (**feature freeze**) |
| **Thu 14** | Seed demo account with realistic data; rehearse the demo script |
| **Fri 15** | Write the final README (problem, features, research links, setup, screenshots) |
| **Sat 16** | Record the demo video (screen capture + voiceover, 2–3 min) |

## Phase 4: Submit (Sun 17 – Tue 19 Jan)

| Day | Focus |
|---|---|
| **Sun 17** | Final deck; full practice pitch with timer |
| **Mon 18** | Buffer day for anything that broke; **submit early if possible** |
| **Tue 19** | 🚀 **Deadline**: final check of links (repo, live app, video) and submit |

---

## Rules that keep us on track
1. **The demo journey is the product.** If a task doesn't improve the 3-minute demo, it waits.
2. **Feature freeze on Wed 13 Jan.**
3. **Always deployable:** `main` must work; use branches + PRs for features.
4. **Test with real students early** (from 5 Jan). Judges love real evidence.
5. **Hand-write the most important content** (Video #1, demo subject). Don't trust AI blindly for facts.
