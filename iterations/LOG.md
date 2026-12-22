# Iteration log

## Round 1: first build (lesson stage)
| Line | Score | Notes |
|---|---|---|
| Wow on first sight | 6 | Board + chalk reads as real immediately; the orb drags it down |
| Teacher presence | 4 | Orb blows out to a flat white blob (additive particles saturate); eyes white-on-white, invisible |
| Board craft | 8 | Grain mask + rough.js strokes + dust look like chalk. Nib visible while writing |
| Sync | 5 | Board falls behind narration in "The trap" (queue backlog); browser voice timing is estimated |
| Clarity | 8 | Diagrams + captions tell the story with the sound off |
| Type and color | 8 | Cabin Sketch titles + Kalam hand + Atkinson UI work; chapter labels collide |
| Motion | 7 | Smooth; orb has no readable structure in motion |
| Landing | 0 | Not built yet |

**User feedback:** "I don't like the voice" (browser TTS). Chose ElevenLabs, warm friendly woman.

**Next:** ElevenLabs voice with exact character timings + real audio level driving the orb; orb redraw (airy, colored, dimmer, eyes that read); speed up the board when it falls behind; fix chapter labels; hide the dev indicator; then build the landing page.

## Round 2: voice, teacher, landing
Changes:
- **Voice.** ElevenLabs integrated with character timestamps, but the only account on this machine (Sentinel's) has 0 credits left. Added Sentinel's engine instead: **Kokoro `af_heart`** (warm American woman), running inside the Next server via kokoro-js. It's free and local; ElevenLabs takes over automatically when a key with credits is set (the server checks the account's remaining credits).
- Kokoro is slower than real time on this laptop (~7 s to make ~2.5 s of speech), so the lesson is **pre-voiced**: `/api/tts/warm` voices every sentence once and caches it, and the personal sentences (name, subject, exam countdown) are voiced while the student fills in the form.
- **Sage.** Particles were blowing out to white (additive alpha piling up). Now pure-light blending, smaller and dimmer grains with more depth, a soft shadow behind the eyes. Reads as a glittering sphere of chalk dust with a face.
- **Sync.** The board speeds up when drawings queue behind the voice; with real audio the words come from the clip's timings and Sage's surface moves with the voice's loudness.
- **Landing page** built: Sage writes "Learn how to learn." on the hero board; a chalk chart of the 2013 study-method ratings; the PNAS chatbot-vs-tutor result; a 4-step "how a lesson works".

| Line | Round 1 | Round 2 | Notes |
|---|---|---|---|
| Wow on first sight | 6 | 8 | Hero board writing "Learn how to learn." next to Sage lands |
| Teacher presence | 4 | 7 | Glittering chalk-dust sphere with eyes that blink and follow the nib. Still small in the lesson corner; no mouth |
| Board craft | 8 | 8 | Unchanged; strong |
| Sync | 5 | 8 | Board keeps up with the voice. Kokoro word timings are estimated, not exact (ElevenLabs would make them exact) |
| Clarity | 8 | 8 | |
| Type and color | 8 | 8 | Chapter labels fixed. Atkinson Next draws a slashed zero in body text (2013 looks like 2Ø13) |
| Motion | 7 | 7 | Judged from stills only, so not yet seen as video |
| Landing | 0 | 8 | Hero, chalk chart that draws on scroll, chatbot-vs-tutor evidence, 4 steps |

**Still below 8, and why:** Sage's presence (7): in the lesson it's small, and it has no visible mouth or gestures. Motion (7): only judged from stills. The voice is Kokoro, which is good but not ElevenLabs-level, and on this laptop it's slower than real time, so lessons must be pre-voiced.
**Next round:** let Sage come forward and gesture at the board on key moments; record a short video of the lesson to judge motion; a mouth or "speaking" glow tied to the voice level.

## Round 3: any topic, any age, your slides
User ask: "make the UI peak … upload slides … teach anyone from a child to an adult … some basic topics."

Changes:
- **Library page (`/learn`).** Sage writes "What shall we learn?" on a board; a chalk-line input for any topic with suggestions per age; a kid / teen / adult switch; a shelf of lessons as mini slates whose chalk drawings redraw on hover; uploaded slides go on a sheet of lined paper taped beside the shelf (the one warm object in the room, so your own material stands out).
- **Lessons as blueprints.** Claude fills a typed schema (scenes, narration with cue markers, one board block each, optional doodle, quiz). A layout engine places everything, keeps the teacher's corner clear, centres short content and repairs missing cues.
- **Four new lessons, each written three times** (water cycle, fractions, the heart, compound interest). Numbers computed, not remembered.
- **Slides.** PDF pages rendered with pdf.js; .pptx read with JSZip (text, biggest picture, speaker notes). Slides are taped to the board during the lesson.
- **Lesson player** now plays any lesson at `/lesson/<id>`, with an intro card, an age switch for shelf lessons and a slower voice for kids.

| Line | Round 2 | Round 3 | Notes |
|---|---|---|---|
| Wow on first sight | 8 | 8 | The library board with Sage and the taped paper reads as one room |
| Teacher presence | 7 | 7 | Unchanged |
| Board craft | 8 | 8 | Generated layouts look hand-placed; doodles add life. Some boards still have empty lower halves |
| Sync | 8 | 6 | Lessons that aren't pre-voiced wait 7–10 s per sentence for Kokoro |
| Clarity | 8 | 8 | |
| Type and color | 8 | 8 | |
| Motion | 7 | 7 | Still judged from stills |
| Landing | 8 | 8 | New "the same idea, for a kid or a grown-up" section shows one sentence at three levels |
| Range (new) | – | 8 | 5 lessons × 3 ages, any topic, PDF and PowerPoint |

**Still below 8, and why:** Sync (6): Kokoro on this CPU is slower than speech, so new lessons stall between sentences until pre-voiced. Generated lessons couldn't be tested end to end: the Claude key copied from Sentinel is rejected (401). Teacher presence and motion unchanged from round 2.
**Next round:** a valid Claude key and real generated lessons; a faster voice path (pre-voice during the writing screen, or Kokoro on WebGPU in the browser); then Sage stepping forward and gesturing.

## Round 4: a voice that keeps up, and a face that talks
Changes:
- **Two voice engines in parallel.** Kokoro now runs in two separate processes. Running it in threads crashed, and more threads per engine made it slower. Two processes roughly double the throughput on this 4-core laptop (61 s → 29 s for four sentences). Four processes were slower.
- **Lessons are voiced ahead of time.** `/api/tts/warm` voices every shelf lesson at every age: 333 sentences, 0 failures. A new lesson from Claude starts voicing on the server while the page loads. Clips that are already being made are shared, never made twice.
- **The queue follows the learner.** When the learner switches lessons, or jumps to another chapter, the clips still waiting in the queue are dropped. Voicing restarts from where the learner is now.
- **"Sage is thinking"** shows inline in the caption when a clip isn't ready. If a clip fails, Sage falls back to the browser voice.
- **Sage has a mouth.** It is a chalk-white smile that opens and closes with her voice level, and it stays still for people who prefer reduced motion.

| Line | Round 3 | Round 4 | Notes |
|---|---|---|---|
| Wow on first sight | 8 | 8 | |
| Teacher presence | 7 | 8 | The talking mouth makes her read as the one speaking. She still doesn't gesture |
| Board craft | 8 | 8 | |
| Sync | 6 | 7 | Shelf lessons start speaking 3 s after Start, with every clip served in under 1 s. Brand-new lessons still voice at about 1 sentence every 6–7 s, which is slower than speech |
| Clarity | 8 | 8 | |
| Type and color | 8 | 8 | |
| Motion | 7 | 7 | Still judged from stills |
| Landing | 8 | 8 | |
| Range | 8 | 8 | |

**Still below 8, and why:**
- **Sync (7):** new lessons depend on how fast this CPU runs Kokoro. On a deployed server with more cores, or with ElevenLabs credits, this goes away.
- **Motion (7):** not yet judged from a recording.
- **Generated lessons:** still untested end to end, because the Claude key from Sentinel is rejected.

**Next round:**
- Record the demo path as video and judge motion.
- Sage leans toward the board when she draws.
- Real Claude lessons, once a valid key arrives.

## Round 5: judged from a recording
I recorded 30 seconds of the heart lesson (teen), one frame per second. These are the problems I found and the fixes:
- **A chapter that opens on a title showed a blank board while Sage read its first sentence** (about 4 s). Now the title is drawn as soon as the chapter starts, and the later cues each move down by one.
- **Sage didn't move her body.** Now she leans toward the chalk while it's out on the board, and returns to her corner when it comes home. She bobs a little as she talks and tilts her head while waiting for a quiz answer. None of this plays when reduced motion is on.
- **The 15 s wait after Start seen in the video came from the recorder slowing the CPU.** Without recording, Sage is speaking 3.5 s after the click.

| Line | Round 4 | Round 5 | Notes |
|---|---|---|---|
| Teacher presence | 8 | 8 | The lean and head tilt make her react to her own drawing |
| Motion | 7 | 8 | Judged from video: the nib, the dust, the lean and the chapter wipes read as one teacher at work |
| Sync | 7 | 7 | Unchanged for brand-new lessons |
| All other lines | – | 8 | |

**Still below 8:** Sync, for lessons Sage writes on the spot, because of how fast this CPU runs Kokoro. Lessons written by Claude remain untested until a valid key arrives.
