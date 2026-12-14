// Original synthetic call and response, followed by three handclaps. No sampled voices.
import { spawnSync } from "node:child_process";
const hz = 24000,
  out = new Float32Array(hz * 7);
let seed = 27;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let n = 0; n < 56; n++) {
  const pitch = (n % 3 ? 155 : 219) * (1 + 0.19 * (rand() - 0.5));
  const shift = 0.89 + 0.26 * rand();
  for (const beat of [0, 3.18]) {
    for (const [start, dur, tone, f1, f2] of [
      [0, 0.54, 1, 490, 900],
      [0.69, 0.39, 1.25, 830, 1610],
      [1.11, 0.54, 1.12, 510, 1360],
    ]) {
      const offset = Math.floor(hz * (beat + start + 0.15 * rand()));
      let phase = rand() * 6;
      for (let i = 0; i < hz * dur; i++) {
        const t = i / hz / dur;
        phase += (2 * Math.PI * curve(t) * pitch * tone) / hz;
        function curve(x) {
          return (
            0.95 + 0.094 * Math.sin(Math.PI * x) + 0.02 * Math.sin(x * 14 + n)
          );
        }
        const env = Math.min(1, t * 9, (1 - t) * 4);
        let sample = 0;
        for (let k = 1; k <= 15; k++) {
          const f = (k * pitch * tone) / shift;
          sample +=
            Math.sin(k * phase) *
            (0.28 / k +
              Math.exp(-(((f - f1) / 145) ** 2)) +
              0.45 * Math.exp(-(((f - f2) / 187) ** 2)));
        }
        out[offset + i] += env * (sample + 0.23 * (rand() - 0.5));
      }
    }
    for (const tap of [1.91, 2.26, 2.63]) {
      const offset = Math.floor(hz * (beat + tap + rand() * 0.073));
      for (let j = 0; j < 4000; j++)
        out[offset + j] += 6 * (rand() - 0.5) * Math.exp(-j / 735);
    }
  }
}
for (let i = 0; i < out.length; i++) {
  if (i > 5467) out[i] += 0.27 * out[i - 5467] + 0.18 * out[i - 3029];
  out[i] = 0.8 * Math.tanh(out[i] / 24);
}
const res = spawnSync(
  "ffmpeg",
  [
    "-v",
    "error",
    "-y",
    "-f",
    "f32le",
    "-ar",
    String(hz),
    "-i",
    "-",
    "-b:a",
    "96k",
    "public/capture/hatters.mp3",
  ],
  { input: Buffer.from(out.buffer) },
);
if (res.status !== 0) throw Error(String(res.stderr));
