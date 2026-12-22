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
