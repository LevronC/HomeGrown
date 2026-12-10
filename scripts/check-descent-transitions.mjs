import {chromium} from 'playwright';import fs from 'node:fs/promises';
const base=process.env.BASE_URL??'http://127.0.0.1:3111';
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=metal']});
const failures=[],runs={};
try{for(const [width,height] of [[1440,900],[390,844]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'});
 await page.addInitScript(()=>{
  window.__contexts=[];window.__peakContexts=0;const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(...args){const gl=original.apply(this,args);if(gl&&String(args[0]).startsWith('webgl')&&!window.__contexts.includes(gl)){window.__contexts.push(gl);window.__peakContexts=Math.max(window.__peakContexts,window.__contexts.filter(g=>!g.isContextLost()).length);}return gl;};
 });
 await page.goto(base,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__descentMap?.loaded());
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
   return {contexts,peak:window.__peakContexts,mapVisible:!!map,paper:paper/(w*h/4),black:black/(w*h/4),released:window.__releasedMapContext?.isContextLost()??false,probe:window.__handoverProbe};
  });samples.push({t,...sample});
  const bad=[];if(sample.error)bad.push(sample.error);if(sample.contexts>2||sample.peak>2)bad.push('More than two WebGL contexts');
  if(t>.88&&(sample.contexts!==1||!sample.released||sample.mapVisible))bad.push('Map context not released after handover');
  if(sample.paper>.9)bad.push('Paper-only frame');if(sample.black>.95)bad.push('Blank black frame');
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
await fs.mkdir('docs/slice/v4',{recursive:true});await fs.writeFile('docs/slice/v4/transitions.json',JSON.stringify({failures,runs},null,2)+'\n');
console.log(`Whole descent/handover: ${failures.length} failures`);if(failures.length){console.log(failures.slice(0,12));process.exitCode=1;}
