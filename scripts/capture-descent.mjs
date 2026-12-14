/** Captures route stills, one 15-second scroll video, measured cold-cache bytes and GL lifecycle. */
import {chromium} from 'playwright';import fs from 'node:fs/promises';import sharp from 'sharp';import {execFileSync} from 'node:child_process';
import {STAGES,HANDOVER} from '../src/lib/descent/path.ts';
const base=process.env.BASE_URL??'http://127.0.0.1:3111',out='docs/slice/v4';
await fs.mkdir(`${out}/stills`,{recursive:true});await fs.mkdir('public/stills/descent',{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=metal']});
const results={};
try{for(const [width,height] of [[1440,900],[390,844]]){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference',recordVideo:{dir:`.cache/video-${width}`,size:{width,height}}});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.__contexts=[];const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(...args){const ctx=original.apply(this,args);if(ctx&&String(args[0]).startsWith('webgl')&&!window.__contexts.includes(ctx))window.__contexts.push(ctx);return ctx;};
 });
 const cdp=await ctx.newCDPSession(page);await cdp.send('Network.enable');
 let bytes=0;cdp.on('Network.loadingFinished',e=>{bytes+=e.encodedDataLength;});
 await page.goto(new URL("/?story=1",base).href,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__descentMap?.loaded());
 await page.screenshot({path:`${out}/stills/kween-${width}.png`});
 const range=await page.evaluate(()=>document.getElementById('pre-match').offsetHeight-innerHeight);
 // Animation uses one browser rAF clock; no accumulated Playwright wheel overhead.
 await page.evaluate(({range})=>new Promise(resolve=>{const start=performance.now();function step(now){const p=Math.min(1,(now-start)/15000);window.scrollTo(0,range*p);if(p<1)requestAnimationFrame(step);else resolve();}requestAnimationFrame(step);}),{range});
 await page.waitForTimeout(500);
 const measured={bytes,MB:bytes/1e6,contexts:await page.evaluate(()=>window.__contexts.map(g=>({lost:g.isContextLost()}))),errors};
 const video=page.video();await ctx.close();await video.saveAs(`${out}/after-${width}.webm`);
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',`${out}/after-${width}.webm`,'-vf',`fps=1,scale=${width===390?195:360}:-2,tile=6x4:padding=4:margin=4:color=white`,'-frames:v','1','-q:v','3',`${out}/after-${width}-contact.jpg`]);
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'}),p=await c.newPage();await p.goto(new URL("/?story=1",base).href,{waitUntil:'networkidle'});
 for(const s of STAGES){await p.evaluate(t=>window.scrollTo(0,t*(document.getElementById('pre-match').offsetHeight-innerHeight)),s.capture);await p.waitForTimeout(1000);
  await p.screenshot({path:`${out}/stills/${s.id}-${width}.png`});
  const canvas=p.locator(s.capture<HANDOVER?'[data-map] canvas':'canvas').last();const buf=await canvas.screenshot();await sharp(buf).webp({quality:85}).toFile(`public/stills/descent/${s.id}-${width}.webp`);
 }
 await c.close();results[width]=measured;console.log(width,measured);
}}finally{await browser.close();}
await fs.writeFile(`${out}/transfer.json`,JSON.stringify(results,null,2)+'\n');
