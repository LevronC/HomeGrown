#!/usr/bin/env node
/** Reproducible path-only fetch. Record cover first; never enumerate a geographic box. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const manifest=JSON.parse(await fs.readFile('public/tiles/path-manifest.json','utf8'));
const cap=Number(process.env.TILE_CAP??900),delay=Number(process.env.TILE_DELAY_MS??300);
if(delay<250)throw Error('Minimum polite delay is 250 ms');
const entries=new Map();
for(const list of Object.values(manifest))for(const [key,t] of Object.entries(list))entries.set(key,Math.min(t,entries.get(key)??1));
if(entries.size>cap)throw Error(`Path requires ${entries.size} tiles, cap ${cap}. Review path before fetching.`);
const headers={'User-Agent':'Matchday27-Portfolio/1.0 (path-only public-domain imagery; contact: kweritlevi@gmail.com)'};
let done=0;
for(const [key] of [...entries].sort((a,b)=>a[1]-b[1]||Number(a[0].split('/')[0])-Number(b[0].split('/')[0]))){
 const [z,y,x]=key.split('/').map(Number);if(z>16||z<0||x<0||y<0||x>=2**z||y>=2**z)throw Error(`Bad tile ${key}`);
 // High-latitude regional Alaska imagery is excluded, including any accidental path regression.
 const lon=(x+.5)/2**z*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/2**z)))*180/Math.PI;
 if(z>=4&&lat>50&&lon<-130)throw Error(`Path unexpectedly includes Alaska: ${key}`);
 const file=`public/tiles/usgs/${key}.jpg`;let valid=false;
 try{const m=await sharp(file).metadata();valid=m.width===256&&m.height===256&&m.format==='jpeg';}catch{}
 if(!valid){
  let saved=false;
  for(let attempt=0;attempt<5;attempt++){
   const r=await fetch(`https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${key}`,{headers,signal:AbortSignal.timeout(30000)}).catch(()=>null);
   if(r?.ok){const buf=Buffer.from(await r.arrayBuffer());const m=await sharp(buf).metadata();if(m.width!==256||m.height!==256)throw Error(`Invalid imagery ${key}`);await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file+'.part',m.format==='jpeg'?buf:await sharp(buf).jpeg({quality:85}).toBuffer());await fs.rename(file+'.part',file);saved=true;break;}
   if(r?.status===404)throw Error(`Missing source tile ${key}`);
   await new Promise(r2=>setTimeout(r2,Math.max(1000*2**attempt,Number(r?.headers.get('retry-after')??0)*1000)));
  }
  if(!saved)throw Error(`Download failed ${key}`);
  await new Promise(r=>setTimeout(r,delay));
 }
 if(++done%50===0)console.log(`${done}/${entries.size}`);
}
await import("./repair-tile-nodata.mjs");
const report={};for(const [bp,tiles] of Object.entries(manifest)){let bytes=0;for(const key of Object.keys(tiles))bytes+=(await fs.stat(`public/tiles/usgs/${key}.jpg`)).size;report[bp]={tiles:Object.keys(tiles).length,bytes,MB:bytes/1e6};}
await fs.writeFile('public/tiles/budget.json',JSON.stringify(report,null,2)+'\n');console.log(report);
