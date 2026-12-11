#!/usr/bin/env node
/**
 * Favicon: a plain "27" in white on Stetson green (#095540). No Stetson or Hatters marks.
 * The digits are stroked paths (no font dependency). Writes src/app/icon.svg, src/app/favicon.ico
 * (PNG-in-ICO: 16, 32, 48) and src/app/apple-icon.png (180, square: iOS rounds it).
 */
import fs from "node:fs/promises";
import sharp from "sharp";

const GREEN = "#095540";
const digits = `<g fill="none" stroke="#ffffff" stroke-width="3.1" stroke-linejoin="miter" stroke-linecap="butt">
    <path d="M6.6 12.3C6.6 10 8.3 8.6 10.6 8.6C12.9 8.6 14.6 10 14.6 12.1C14.6 14 13.3 15.3 11.6 16.9L7.1 21.9H15.4"/>
    <path d="M16.8 10.15H25.4L19.6 23.6"/>
  </g>`;
const svg = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${rx}" fill="${GREEN}"/>${digits}</svg>\n`;

await fs.writeFile("src/app/icon.svg", svg(6));
const png = (size, rx) => sharp(Buffer.from(svg(rx)), { density: (72 * size) / 32 }).resize(size, size).png().toBuffer();
await fs.writeFile("src/app/apple-icon.png", await png(180, 0));

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(s, 6)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
await fs.writeFile("src/app/favicon.ico", Buffer.concat([header, ...images]));
// Preview sheet for review (not shipped).
const sheet = await sharp({ create: { width: 360, height: 200, channels: 3, background: "#ece8e0" } })
  .composite([
    { input: await png(16, 6), left: 20, top: 20 },
    { input: await png(32, 6), left: 50, top: 20 },
    { input: await png(48, 6), left: 100, top: 20 },
    { input: await png(180, 0), left: 170, top: 10 },
  ]).png().toBuffer();
await fs.writeFile(process.argv[2] ?? "/dev/null", sheet);
console.log("icons written", { ico: offset });
