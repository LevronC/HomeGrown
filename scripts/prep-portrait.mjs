#!/usr/bin/env node
/**
 * Prepares /capture/photo/levi.jpg into public/capture/levi-portrait.png
 * (4:5 editorial crop, optional cutout if Python rembg is available).
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const projDir = process.cwd();
const rawPhoto = path.join(projDir, "capture/photo/levi.jpg");
const outDir = path.join(projDir, "public/capture");
const outFile = path.join(outDir, "levi-portrait.png");

if (!fs.existsSync(rawPhoto)) {
  console.log("MISSING: capture/photo/levi.jpg not found. Using neutral silhouette placeholder.");
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });

try {
  // Attempt cutout via rembg if installed, else clean 4:5 crop via sips/ffmpeg
  execSync(`python3 -c "import rembg"`, { stdio: "ignore" });
  execSync(
    `python3 -c "from PIL import Image; from rembg import remove; img = remove(Image.open('${rawPhoto}')); w,h = img.size; target_w = min(w, int(h*0.8)); target_h = int(target_w*1.25); left = (w-target_w)//2; img.crop((left, 0, left+target_w, target_h)).resize((960, 1200)).save('${outFile}')"`,
    { stdio: "inherit" }
  );
  console.log("Prepared portrait cutout:", outFile);
} catch {
  try {
    execSync(`ffmpeg -y -i "${rawPhoto}" -vf "crop=min(iw\\,ih*4/5):min(ih\\,iw*5/4),scale=960:1200" "${outFile}"`, {
      stdio: "inherit",
    });
    console.log("Prepared 4:5 portrait crop:", outFile);
  } catch {
    fs.copyFileSync(rawPhoto, outFile);
    console.log("Copied portrait to:", outFile);
  }
}
