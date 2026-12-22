# 02 — Product Spec

> Working name: **StudyPilot** (placeholder, so rename freely)

## The problem
- Most students were never taught *how* to study. They default to rereading, highlighting and cramming, which are the least effective methods ([research](01-research.md#1-what-the-research-says-works)).
- One-on-one tutoring is the most effective form of teaching we know of (Bloom's 2σ), but most students can't afford it.
- Generic AI chatbots make this worse: students use them to get answers, and their exam scores drop (Bastani et al., 2025, PNAS: −17%).

## The solution (one sentence)
**A personal AI tutor that first teaches you *how* to learn, then teaches you *what* to learn using the methods proven to work: active recall, spaced review, and a Socratic tutor that makes you think instead of giving you answers.**

## Who it's for
- **Primary:** secondary school and university students preparing for exams.
- **Secondary (stretch):** teachers who want to see where their class is struggling.

---

## Core user journey (this is the demo)

```
1. Sign up → short onboarding
      - subjects, upcoming exams and dates, hours available per week
      - quick 5-question diagnostic per subject (prior knowledge, not "learning style")

2. ▶ Watch Video #1: "How to Actually Study" (personalized)
      - ~4 min, segmented into chapters, uses the student's name, subject and exam date
      - ends with a 3-question recall quiz (we practice what we preach)

3. Get a study plan
      - auto-generated weekly calendar working backward from exam dates
      - spaced review sessions + new-topic sessions + mixed practice

4. Study session (daily loop)
      a. Topic guide video (short, AI-generated, 1–3 min segments)
      b. Socratic tutor chat: works through problems with hints, never just answers
      c. Recall check: student answers questions from memory
      d. Cards scheduled for spaced review (FSRS)

5. Progress dashboard
      - "What you remember" (retention estimate per topic), not just "time studied"
      - streak, upcoming reviews, exam readiness %
```

---

## Features: MVP vs stretch

### MVP (must exist for the demo)
| # | Feature | Notes |
|---|---|---|
| 1 | Auth + onboarding | Subjects, exam dates, weekly hours, diagnostic quiz |
| 2 | **Video #1: How to Study** | Script written by us from the research doc; personalized intro; rendered from scene data + narration |
| 3 | **Socratic AI tutor chat** | Guardrailed: hint ladder, student attempts first, checks understanding. Can ground on uploaded notes/PDF |
| 4 | **AI topic guide videos** | Student picks a topic → AI writes a segmented script → played as an animated slide video with narration |
| 5 | Recall quizzes + flashcards | Generated from the lesson or the student's notes; free-recall answers graded by AI |
| 6 | Spaced repetition scheduler | `ts-fsrs`; daily "due reviews" queue |
| 7 | Study planner | Weekly plan generated from exams + hours available |
| 8 | Progress dashboard | Retention per topic, due reviews, streak |

### Stretch (only if MVP is solid)
- Upload notes/slides/PDF → auto-generate a course (lessons + cards)
- Voice mode for the tutor (talk it through)
- Teacher dashboard (class-level weak spots)
- Interleaved "mixed exam" mode
- Offline/low-bandwidth mode (important for some regions)
- Export the video to MP4 and share
- Multi-language support (tutor and videos in local languages)

### Explicitly out of scope
- "Learning style" quizzes (debunked; see research doc)
- Writing students' homework or essays for them
- Social feed, leaderboards against others (distracting; keep streaks personal)

---

## Tutor behavior rules (the "guardrails")
These become the system prompt. They come from Bastani 2025 and Kestin 2025.

1. **Never give the final answer first.** Ask what the student has tried, then give the smallest helpful hint.
2. **Hint ladder:** nudge → targeted hint → worked sub-step → full worked solution, only after real attempts, followed by a similar practice problem.
3. **Make the student explain.** "Why does that step work?" "Can you say that in your own words?"
4. **One idea at a time.** Short messages; manage cognitive load.
5. **Check understanding with retrieval,** not "does that make sense?" Ask a question instead.
6. **Accurate feedback.** Say clearly when something is wrong, and why, kindly.
7. **Ground in material.** When notes or a verified solution exist, use them. If unsure, say so.
8. **Encourage effort, not intelligence** ("you worked through that well," not "you're smart").
9. **Exam-cheating requests** (e.g., "just write my essay"): redirect to helping them do it themselves.

---

## Video #1 script outline: "How to Actually Study" (~4 min, 6 chapters)

| Ch | Title | Key point | Visual idea |
|---|---|---|---|
| 0 | Hi {name} 👋 | "You have {exam} in {N} days. Here's how to use them." | Countdown to exam date |
| 1 | Your brain forgets | Forgetting curve: most new info fades within days without review | Animated Ebbinghaus curve dropping |
| 2 | The trap | Rereading and highlighting *feel* productive but are low-utility (illusion of fluency) | "Feels like learning" vs "actually remembered" bar chart |
| 3 | Test yourself | Retrieval practice is the #1 method: close the book and recall | Brain "pulling out" vs "pouring in" |
| 4 | Space it out | Spaced reviews flatten the forgetting curve; cramming doesn't stick | Curve resetting higher with each review |
| 5 | Mix and explain | Interleave problem types; explain *why* to yourself | Shuffled cards; speech bubble "because…" |
| 6 | How StudyPilot does this for you | Your plan, your reviews, your tutor will push you to think | App UI montage → "Let's try it" → 3-question recall quiz |

Rules (Mayer): narration, not walls of text; one key phrase on screen per scene; segment chapters; no background music under the voice.

---

## Pitch angle for judges
1. **Problem:** students study the wrong way; tutoring is unequal; ChatGPT makes it worse (−17%).
2. **Insight:** the science of learning is settled on what works, but nobody makes students do it.
3. **Product:** demo the journey above (video → tutor → recall → plan → dashboard).
4. **Why it works:** every feature maps to a study (show the research → feature table).
5. **Evidence:** a small pilot with real classmates (even 5–10 students), with before/after quiz scores or feedback.
6. **Impact and scale:** cost per student vs a human tutor; languages; low bandwidth.

## Open questions for the team
- [ ] Confirm the **exact submission deadline** (Jan 4 or Jan 19?) and the judging criteria
- [ ] Any required tech, sponsor APIs, or theme constraints in the hackathon rules?
- [ ] Target students: secondary school or university? Which country or curriculum for the demo?
- [ ] Which 1–2 subjects for the demo content (e.g., Biology + Math)?
- [ ] Final product name
