// Bake the CC0 Red Brick and Rough Concrete scans from Poly Haven to three
// independent data channels. All maps share the original seamless UVs.
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const size = 512;
async function source(id, map) {
  const root = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k";
  const jpg = execFileSync(
    "curl",
    ["-fsSL", "--retry", "2", `${root}/${id}/${id}_${map}_1k.jpg`],
    { maxBuffer: 4 * 1024 ** 2 },
  );
  return sharp(jpg).resize(size).toColourspace("srgb").raw().toBuffer();
}
const brick = await source("red_brick", "diff");
const cavity = await source("red_brick", "ao");
const brickNormal = await source("red_brick", "nor_gl");
const stone = await source("rough_concrete", "diff");
const stoneNormal = await source("rough_concrete", "nor_gl");
const data = new Uint8ClampedArray(3 * size * size);
for (let i = 0; i < data.length; i += 3) {
  // The gap between red and blue separates the clay from the mortar.
  data[i] = 32 + 1.7 * (brick[i] - brick[i + 2]);
  // Preserve relief under the arcade with sky exposure from the upwards
  // component of each scanned normal. Centre brightness at half scale.
  data[i + 1] =
    brick[i + 1] +
    26 +
    (cavity[i] - 237) * 0.64 +
    (brickNormal[i + 1] - 129) * 0.91;
  data[i + 2] = 128 + (stone[i] - 184) * 1.48 + (stoneNormal[i + 1] - 127) * 0.51;
}
await mkdir("public/surfaces", { recursive: true });
await sharp(data, { raw: { width: size, height: size, channels: 3 } })
  .webp({ quality: 89, smartSubsample: true })
  .toFile("public/surfaces/facade-detail.webp");
