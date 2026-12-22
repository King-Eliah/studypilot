// One Kokoro voice process. The server runs a small pool of these (see src/lib/kokoro.ts): onnxruntime
// can't be loaded twice in one process, and on a 4-core laptop two processes make speech about twice
// as fast as one, because the quantised model mostly runs on a single core.
// Messages in: { id, text, voice }. Messages out: { id, samples (Float32Array), rate } or { id, error }.
import { createRequire } from "node:module";
// the CommonJS build: its ES module build expects __dirname, which ES modules do not have
const { KokoroTTS } = createRequire(import.meta.url)("kokoro-js");

let tts = null;
const ready = KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" }).then((m) => (tts = m));
ready.then(() => process.send?.({ ready: true })).catch(() => {});

let chain = Promise.resolve();
process.on("message", ({ id, text, voice }) => {
  chain = chain.then(async () => {
    try {
      await ready;
      const out = await tts.generate(text, { voice, speed: 0.95 });
      process.send({ id, samples: out.audio, rate: out.sampling_rate });
    } catch (e) {
      process.send({ id, error: String(e?.message ?? e) });
    }
  });
});
// leave with the server
process.on("disconnect", () => process.exit(0));
