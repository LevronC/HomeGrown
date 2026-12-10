/** USGS MIXED transparent pixels are filled from the nearest available parent before JPEG encoding. */
import fs from 'node:fs/promises';import sharp from 'sharp';
const manifest=JSON.parse(await fs.readFile('public/tiles/path-manifest.json','utf8'));
const keys=[...new Set(Object.values(manifest).flatMap(Object.keys))].sort((a,b)=>+a.split('/')[0]-+b.split('/')[0]);
let fixed=0;
for(const key of keys){
 const file=`public/tiles/usgs/${key}.jpg`;
 const pixels=await sharp(file).raw().toBuffer();let black=0;for(let i=0;i<pixels.length;i+=3)if(pixels[i]===0&&pixels[i+1]===0&&pixels[i+2]===0)black++;
 if(black<12)continue;
 const r=await fetch(`https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${key}`,{headers:{'User-Agent':'Matchday27-Portfolio/1.0 (path tile alpha verification; kweritlevi@gmail.com)'}});if(!r.ok)throw Error(key);
 const raw=Buffer.from(await r.arrayBuffer()),meta=await sharp(raw).metadata();
 if(meta.hasAlpha){
  const [z,y,x]=key.split('/').map(Number);let p=z-1,parent;
  while(p>=0){const scale=2**(z-p);try{parent=await sharp(`public/tiles/usgs/${p}/${Math.floor(y/scale)}/${Math.floor(x/scale)}.jpg`).resize(256*scale,256*scale).extract({left:(x%scale)*256,top:(y%scale)*256,width:256,height:256}).toBuffer();break;}catch{p--;}}
  if(!parent)throw Error(`Missing parent for ${key}`);
  await fs.writeFile(file,await sharp(parent).composite([{input:raw}]).jpeg({quality:85}).toBuffer());fixed++;
 }
 await new Promise(r=>setTimeout(r,300));
}
console.log({fixed});
