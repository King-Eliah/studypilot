// Runs Kokoro in its own thread so generating speech never freezes the web server.
// Messages in: { id, text, voice }. Messages out: { id, samples (Float32Array), rate } or { id, error }.
import { parentPort } from "node:worker_threads";
import { createRequire } from "node:module";
// the CommonJS build: its ES module build expects __dirname, which ES modules do not have
const { KokoroTTS } = createRequire(import.meta.url)("kokoro-js");

let tts = null;
const ready = KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" }).then((m) => (tts = m));

let chain = Promise.resolve();
parentPort.on("message", ({ id, text, voice }) => {
  chain = chain.then(async () => {
    try {
      await ready;
      const out = await tts.generate(text, { voice, speed: 0.95 });
      parentPort.postMessage({ id, samples: out.audio, rate: out.sampling_rate });
    } catch (e) {
      parentPort.postMessage({ id, error: String(e?.message ?? e) });
    }
  });
});
