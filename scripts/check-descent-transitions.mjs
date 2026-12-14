import {chromium} from 'playwright';import fs from 'node:fs/promises';import sharp from 'sharp';
// readPixels can only see a renderer created with preserveDrawingBuffer (the NEXT_PUBLIC_PRESERVE_BUFFER=1 test build, and the map).
// Without it the buffer reads back black after compositing, so the normal build is verified with page screenshots instead,
// which capture the composited output. Screenshot checks run on every build.
async function screenshotShares(png){const {data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});let paper=0,black=0,n=0;
 for(let j=0;j<data.length;j+=12){n++;if(Math.abs(data[j]-236)<6&&Math.abs(data[j+1]-232)<6&&Math.abs(data[j+2]-224)<6)paper++;if(data[j]+data[j+1]+data[j+2]<8)black++;}
 return {paper:paper/n,black:black/n,w:info.width,h:info.height};}
const base=process.env.BASE_URL??'http://127.0.0.1:3111';
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=metal']});
const failures=[],runs={},handoverShots={};
try{for(const [width,height] of [[1440,900],[390,844]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'});
 await page.addInitScript(()=>{
  window.__contexts=[];window.__peakContexts=0;const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(...args){const gl=original.apply(this,args);if(gl&&String(args[0]).startsWith('webgl')&&!window.__contexts.includes(gl)){window.__contexts.push(gl);window.__peakContexts=Math.max(window.__peakContexts,window.__contexts.filter(g=>!g.isContextLost()).length);}return gl;};
 });
 await page.goto(new URL("/?story=1",base).href,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__descentMap?.loaded());
 const range=await page.evaluate(()=>document.getElementById('pre-match').offsetHeight-innerHeight),samples=[];
 for(let i=0;i<=180;i++){
  const t=i/180;await page.evaluate(y=>window.scrollTo(0,y),Math.round(range*t));
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  const sample=await page.evaluate(()=>{
   const map=document.querySelector('[data-map] canvas'),canvas=map??document.querySelector('canvas');const gl=canvas?.getContext('webgl2')??canvas?.getContext('webgl');
   const contexts=window.__contexts.filter(g=>!g.isContextLost()).length;
   if(!gl||gl.isContextLost())return {error:'No active visible renderer',contexts};
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let paper=0,black=0;for(let j=0;j<pixels.length;j+=16){if(Math.abs(pixels[j]-236)<6&&Math.abs(pixels[j+1]-232)<6&&Math.abs(pixels[j+2]-224)<6)paper++;if(pixels[j]+pixels[j+1]+pixels[j+2]<8)black++;}
   const stadium=document.querySelector('canvas:not([data-map] canvas)'),rect=stadium?.getBoundingClientRect(),style=stadium&&getComputedStyle(stadium);
   return {preserve:!!gl.getContextAttributes()?.preserveDrawingBuffer,stadiumShown:!!stadium&&!map&&rect.width>=innerWidth-1&&rect.height>=innerHeight-1&&style.visibility!=='hidden'&&style.opacity!=='0',contexts,peak:window.__peakContexts,mapVisible:!!map,paper:paper/(w*h/4),black:black/(w*h/4),released:window.__releasedMapContext?.isContextLost()??false,probe:window.__handoverProbe};
  });
  const png=await page.screenshot({type:'png'});const shot=await screenshotShares(png);sample.screenshot={paper:shot.paper,black:shot.black};
  if(t>=.86){(handoverShots[width]??=[]).push({t,png});}
  samples.push({t,...sample});
  const bad=[];if(sample.error)bad.push(sample.error);if(sample.contexts>2||sample.peak>2)bad.push('More than two WebGL contexts');
  if(t>.88&&(sample.contexts!==1||!sample.released||sample.mapVisible))bad.push('Map context not released after handover');
  if(sample.preserve){if(sample.paper>.9)bad.push('Paper-only frame');if(sample.black>.95)bad.push('Blank black frame');}
  if(sample.screenshot.paper>.9)bad.push('Paper-only screenshot');if(sample.screenshot.black>.95)bad.push('Blank black screenshot');
  if(t>.88&&!sample.stadiumShown)bad.push('Stadium canvas not shown after handover');
  if(sample.probe?.globeVisible&&sample.probe?.stadiumVisible)bad.push('Globe/stadium overlap');
  if(bad.length)failures.push({width,t,bad});
 }
 // Retrace twice: teardown/recreation must not accumulate contexts.
 for(let n=0;n<2;n++){await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(500);await page.evaluate(y=>window.scrollTo(0,y),range);await page.waitForTimeout(500);}
 const active=await page.evaluate(()=>window.__contexts.filter(g=>!g.isContextLost()).length);if(active!==1)failures.push({width,bad:['Reverse-scroll context leak'],active});
 // Preserve the original team sheet coverage check too.
 for(let i=0;i<30;i++){await page.evaluate(i=>window.scrollTo(0,document.getElementById('team-sheet').offsetTop-180+i*830/29),i);await page.waitForTimeout(25);}
 runs[width]=samples;await page.close();
}}finally{await browser.close();}
await fs.mkdir('docs/slice/v4',{recursive:true});
const build=Object.values(runs).flat().some(s=>s.preserve&&s.t>.88)?'test-flag':'normal';
await fs.writeFile(`docs/slice/v4/transitions${build==='normal'?'-normal':''}.json`,JSON.stringify({build,failures,runs},null,2)+'\n');
// Contact sheet of the composited page after the handover, as visual proof for whichever build ran.
for(const [width,shots] of Object.entries(handoverShots)){const cw=width==='390'?130:240,cols=width==='390'?9:6;const tiles=[];let h=0;
 for(const [i,s] of shots.entries()){const img=await sharp(s.png).resize(cw).png().toBuffer();const m=await sharp(img).metadata();h=m.height;tiles.push({input:img,left:(i%cols)*(cw+2),top:Math.floor(i/cols)*(h+2)});}
 await sharp({create:{width:cols*(cw+2),height:Math.ceil(shots.length/cols)*(h+2),channels:3,background:'#fff'}}).composite(tiles).jpeg({quality:70}).toFile(`docs/slice/v4/handover-${build}-${width}.jpg`);}
console.log(`Build: ${build} (readPixels checks ${build==='normal'?'skipped: no preserved buffer; screenshot checks apply':'and screenshot checks apply'})`);
console.log(`Whole descent/handover: ${failures.length} failures`);if(failures.length){console.log(failures.slice(0,12));process.exitCode=1;}
