// Convert the CC0 source maps listed in README to local WebGL textures.
// Run from the project root. Source JPGs are only needed for this build step.
import sharp from "sharp";
import { mkdir, access } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const cache = ".cache/realism";
const target = "public/surfaces";
await mkdir(cache, { recursive: true });
await mkdir(target, { recursive: true });

async function source(id, panorama = false) {
  const path = `${cache}/${id}.jpg`;
  try {
    await access(path);
  } catch {
    const prefix = "https://dl.polyhaven.org/file/ph-assets/";
    const url = panorama
      ? `HDRIs/extra/Tonemapped%20JPG/${id}.jpg`
      : `Textures/jpg/1k/${id}/${id}_diff_1k.jpg`;
    execFileSync("curl", [
      "--fail",
      "--location",
      "--retry",
      "2",
      "--output",
      path,
      prefix + url,
    ]);
  }
  return sharp(path);
}

for (const [id, width, quality] of [
  ["asphalt_02", 768, 84],
  ["rough_concrete", 512, 81],
  ["leafy_grass", 768, 82],
]) {
  const photo = await source(id);
  await photo.resize(width).webp({ quality }).toFile(`${target}/${id}.webp`);
}

// Align the sun azimuth to the match lighting (west-southwest). The sky only
// needs its upper hemisphere, while the reflection probe needs both halves.
for (const [id, filename, width, sky] of [
  ["park_parking", "reflection", 1024, false],
  ["kloofendal_48d_partly_cloudy_puresky", "sky", 3072, true],
]) {
  const photo = await source(id, true);
  const height = sky ? width / 4 : width / 2;
  const input = await photo
    .resize(width)
    .extract({ left: 0, top: 0, width, height })
    .png()
    .toBuffer();
  const left = Math.round(width * 0.313);
  await sharp({ create: { width, height, channels: 3, background: "#000" } })
    .composite([
      {
        input: await sharp(input)
          .extract({ left: width - left, top: 0, width: left, height })
          .png()
          .toBuffer(),
        top: 0,
        left: 0,
      },
      {
        input: await sharp(input)
          .extract({ left: 0, top: 0, width: width - left, height })
          .png()
          .toBuffer(),
        top: 0,
        left,
      },
    ])
    .webp({ quality: 86 })
    .toFile(`${target}/${filename}.webp`);
}
