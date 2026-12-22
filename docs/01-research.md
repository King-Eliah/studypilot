# 01 — Research: How People Actually Learn (and what that means for our product)

This is the evidence base for the product. Every feature we build should trace back to something on this page. If a feature can't, we should ask why we're building it.

---

## 1. What the research says works

### Two strategies are rated "high utility"
**Dunlosky, Rawson, Marsh, Nathan & Willingham (2013).** *Improving Students' Learning With Effective Learning Techniques.* Psychological Science in the Public Interest, 14(1), 4–58. doi:10.1177/1529100612453266

They reviewed 10 common study techniques and rated how well each works across ages, abilities, subjects and test types.

| Rating | Technique | What it means |
|---|---|---|
| **High** | **Practice testing** (retrieval practice) | Pull information *out* of memory (self-quizzing, flashcards, past papers) instead of putting it back in by rereading |
| **High** | **Distributed practice** (spacing) | Spread study sessions out over days and weeks instead of cramming |
| Moderate | Elaborative interrogation | Ask yourself "why is this true?" and "how does it connect?" |
| Moderate | Self-explanation | Explain each step of a solution to yourself |
| Moderate | Interleaved practice | Mix different problem types in one session instead of doing them in blocks |
| Low | Summarization, highlighting, keyword mnemonic, imagery for text, **rereading** | The methods most students actually use |

**The core insight for our pitch:** most students rely on the low-utility methods (rereading, highlighting) and rarely use the two that work best. Our product makes the high-utility methods the default.

### Retrieval practice beats restudying
- **Roediger & Karpicke (2006).** *Test-Enhanced Learning.* Psychological Science 17(3). Students who were tested on material remembered much more a week later than students who reread it, even though the rereaders *felt* more confident.
- **Karpicke & Blunt (2011).** *Science* 331. Retrieval practice produced more learning than elaborative concept mapping, even on tests that asked for concept maps.
- Recall and short-answer formats tend to work better than multiple choice (they make you produce the answer).

### Spacing beats cramming
- **Cepeda, Pashler, Vul, Wixted & Rohrer (2006).** Psychological Bulletin 132(3). Meta-analysis of distributed practice: spaced study reliably beats massed study.
- **Cepeda et al. (2008).** The best gap between reviews depends on how long you need to remember. A rough rule is that the gap should be about 10–20% of the time until the test.
- **Ebbinghaus forgetting curve.** Memory decays fast without review, and each well-timed review slows the decay. This is a good opening visual for the first video.
- **Modern implementation:** the **FSRS** algorithm (Free Spaced Repetition Scheduler, open source, now built into Anki) predicts when each item is about to be forgotten. There is a TypeScript implementation, `ts-fsrs`, that we can use directly.

### Interleaving
- **Rohrer & Taylor (2007).** Mixing math problem types during practice led to much better test scores than blocked practice, even though practice *felt* harder.

### Desirable difficulties and the illusion of fluency
- **Bjork (1994)** and later work by Bjork & Bjork. Conditions that make learning feel harder (testing, spacing, interleaving) often produce better long-term retention.
- Students often judge their learning by how fluent the material feels, so rereading feels productive even when little is retained. **Our app needs to show students real retention data so they can see the difference.**

### Self-explanation and elaboration
- **Chi et al. (1994).** Students prompted to explain text to themselves understood it better. This is how our AI tutor should behave: it should get the student to do the explaining.

### Dual coding, concrete examples, and multimedia design (for our videos)
- **Mayer's multimedia learning principles** (Mayer, *Multimedia Learning*). Rules for the guide videos:
  - **Segmenting:** short chunks, with the learner controlling the pace. Aim for 1–3 minute segments, not 20-minute lectures.
  - **Signaling:** highlight the key point on screen.
  - **Coherence:** cut decorative extras, background music behind speech and tangents.
  - **Modality:** narration plus visuals beats on-screen text plus visuals.
  - **Redundancy:** don't put the full narration on screen as text. Use short keywords, and offer captions as an option.
  - **Personalization:** a conversational "you" style beats a formal one.
- **Concrete examples:** abstract ideas stick better when paired with several specific examples.

---

## 2. One-on-one tutoring is the gold standard, and AI can approximate it if designed well

- **Bloom (1984).** *The 2 Sigma Problem.* Students who were tutored one-on-one with mastery learning performed about 2 standard deviations above students in conventional classes. Bloom framed it as an open problem: how do we get that effect at scale? **This is our "why now" slide.**
- **VanLehn (2011).** Educational Psychologist 46(4). Later analysis found that human tutoring has a smaller effect than 2σ (about d = 0.79), and that step-based intelligent tutoring systems come close (about d = 0.76). Tutoring helps a lot, though not quite as much as the famous 2σ number suggests. Quote the realistic number if a judge pushes back.

### Recent AI-tutor evidence, both positive and negative

**Positive: Kestin, Miller et al. (2025).** *AI tutoring outperforms in-class active learning: an RCT introducing a novel research-based design in an authentic educational setting.* Scientific Reports (published June 3, 2025).
- Harvard intro physics, randomized controlled trial.
- Students learned significantly more in less time with the AI tutor than with in-class active learning. Median post-test score was 4.5 vs 3.5, and median learning gains were more than double.
- **Why it worked:** the tutor followed good teaching practice. It kept students actively engaged, managed cognitive load, scaffolded step by step, gave accurate feedback, let students set their own pace, and was grounded in pre-written correct solutions so it didn't hallucinate.
- **Caveats:** a single course with Harvard students. The authors don't argue for replacing teachers.

**Negative: Bastani, Bastani, Sungu et al. (2025).** *Generative AI without guardrails can harm learning: Evidence from high school mathematics.* PNAS 122(26).
- About 1,000 high school math students in Turkey.
- **"GPT Base"**, a plain ChatGPT-style assistant: +48% on practice, but **−17% on the exam without AI** compared with students who had no AI. Students used it as a crutch to get answers.
- **"GPT Tutor"**, which had guardrails (hints, no full answers, teacher-written solutions behind the scenes): +127% on practice, and **no harm** on the exam.
- Students in the Base group *believed* they had learned as much. This is another illusion of fluency.

**Lesson for us:** an AI that hands out answers makes students worse. Our tutor must be Socratic by design: hints before answers, the student attempts first, explanations come from the student, and it checks for real retention later. **This is a core differentiator and should be in the pitch.**

---

## 3. Myths we will NOT build on

| Myth | Evidence | What we do instead |
|---|---|---|
| **"Learning styles"** (visual / auditory / kinesthetic learners) | **Pashler, McDaniel, Rohrer & Bjork (2008)**, Psych. Science in the Public Interest. There is no good evidence that matching teaching to a learner's preferred style improves learning. | Personalize on **what actually matters**: prior knowledge, goals, exam dates, available time, pace, and interests (for examples). Use multimodal content (dual coding) for everyone. |
| "Rereading and highlighting are good study methods" | Rated low utility (Dunlosky 2013) | Replace them with active recall prompts |
| "If it feels easy, I'm learning" | Illusion of fluency (Bjork) | Show retention stats; make sessions appropriately hard |
| "Cramming the night before works" | Works briefly, then is forgotten fast (Cepeda 2006) | Auto-schedule spaced sessions backward from the exam date |

Judges in education often know the learning-styles myth. Saying explicitly that we *don't* use it is a credibility signal.

---

## 4. Other evidence-informed supports (use lightly, don't over-claim)

- **Sleep** consolidates memory. Nudge students away from all-nighters before exams.
- **Metacognition and self-regulated learning (Zimmerman):** plan → monitor → reflect cycles. This maps to the weekly plan, the progress dashboard and a short reflection after each session.
- **Feedback** is one of the strongest influences on achievement (Hattie & Timperley, 2007), when it's specific and about the task.
- **Pomodoro and timeboxing:** popular, but with thin direct evidence. Offer it as a timer option, not as "science".

---

## 5. Research → feature map

| Principle | Feature |
|---|---|
| Retrieval practice | Every lesson ends with recall questions; flashcards generated from the student's own notes; "explain it back to me" prompts |
| Spacing | FSRS-scheduled reviews; study planner that works backward from exam dates |
| Interleaving | Mixed-practice sessions that combine topics once the basics are known |
| Self-explanation / elaboration | Socratic tutor asks "why?" and "how does this connect to X?" and has the student explain steps |
| Guardrails (Bastani 2025) | Tutor gives a hint ladder and never jumps straight to the final answer; solution grounding |
| Research-based tutor design (Kestin 2025) | Step-by-step scaffolding, cognitive-load control, self-pacing, grounded in uploaded or verified material |
| Mayer multimedia principles | Short, segmented guide videos with narration and visuals, signaled key points, captions optional |
| Illusion of fluency | Retention dashboard: "what you remember" vs "what you studied" |
| Bloom 2σ / VanLehn | The overall product: a 1:1 tutor for every student |

---

## Sources (verified Dec 2026)

- Dunlosky et al. 2013: https://www.psychologicalscience.org/news/releases/which-study-strategies-make-the-grade.html
- Kestin et al. 2025 (Scientific Reports, open access): https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/
- Harvard Gazette coverage: https://news.harvard.edu/gazette/story/2024/09/professor-tailored-ai-tutor-to-physics-course-engagement-doubled/
- Hechinger Report caveats: https://hechingerreport.org/proof-points-ai-tutor-harvard-physics/
- Bastani et al. 2025 (PNAS): https://papers.ssrn.com/abstract=4895486
- Wharton summary: https://knowledge.wharton.upenn.edu/article/without-guardrails-generative-ai-can-harm-education/

Other citations (Roediger & Karpicke 2006, Karpicke & Blunt 2011, Cepeda 2006/2008, Rohrer & Taylor 2007, Bloom 1984, VanLehn 2011, Pashler 2008, Chi 1994, Mayer) are standard references in the field. **Before they go on a slide, someone should check each one against Google Scholar.**
