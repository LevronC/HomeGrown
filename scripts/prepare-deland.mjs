// A 2.56 km context tile centred on the Spec Martin stadium aerial.
// The bundled USGS XYZ tiles are stored in z/y/x order.
import sharp from "sharp";
const layers = [];
for (let y = 27241; y <= 27245; y++)
  for (let x = 17965; x <= 17970; x++)
    layers.push({
      input: "public/tiles/usgs/16/" + y + "/" + x + ".jpg",
      left: (x - 17965) * 256,
      top: (y - 27241) * 256,
    });
const joined = await sharp({
  create: { width: 1536, height: 1280, channels: 3, background: "#000000" },
})
  .composite(layers)
  .png()
  .toBuffer();
await sharp(joined)
  .extract({ left: 98, top: 30, width: 1226, height: 1226 })
  .resize(1024)
  .webp({ quality: 76 })
  .toFile("public/aerial/deland.webp");
