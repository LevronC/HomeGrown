// Capture the same stadium cameras and match diagrams used by the live experience.
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { STAGES } from '../src/lib/descent/path.ts';

const base = process.env.BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=metal']});
try {
  for (const width of [1440,390]) {
    const page = await browser.newPage({viewport:{width,height:width===390?844:900},colorScheme:'light'});
    await page.goto(new URL("/?story=1",base).href);
    await page.waitForFunction(()=>window.__platesReady);
    for (const stage of STAGES.filter(s=>['uganda','africa','usa','arc'].includes(s.id))) {
      await page.evaluate(t=>scrollTo(0,t*(document.querySelector('#pre-match').offsetHeight-innerHeight)),stage.capture);
      await page.waitForFunction(id=>document.querySelector('[data-map]')?.dataset.stage===id,stage.id);
      await page.waitForFunction(()=>window.__descentMap?.areTilesLoaded());
      // Read only the rendered map; DOM captions remain accessible overlay text.
      const url=await page.locator('[data-map] canvas').evaluate(c=>c.toDataURL());
      await sharp(Buffer.from(url.split(',')[1],'base64')).flatten({background:'#071b24'}).webp({quality:86}).toFile('public/stills/descent/'+stage.id+'-'+width+'.webp');
    }
    for (const night of [true,false]) {
      await page.emulateMedia({colorScheme:night?'dark':'light'});
      const dir='public/stills'+(night?'/night':'');
      await fs.mkdir(path.join(dir,'moves'),{recursive:true});
      const files=(await fs.readdir('public/stills')).filter(f=>width===390?f.endsWith('-390.webp'):f.endsWith('.png'));
      const shots=files.map(file=>({file:night?file.replace('.png','.webp'):file,preset:file.split('.')[0].replace('-390',''),move:''}));
      for(const [move,preset] of Object.entries({gripper:'high-tactical',mukwano:'reverse',floor:'behind-goal-south'})) shots.push({file:'moves/'+move+'-'+width+'.webp',preset:width===390?'behind-goal-south':preset,move});
      for(const {file,preset,move} of shots) {
        await page.goto(base+'/?still=1&preset='+preset+'&move='+move);
        await page.waitForSelector('[data-still-ready=true]');
        await page.waitForTimeout(280);
        await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
        const buffer=await page.locator('canvas').last().screenshot();
        await (file.endsWith('.png')?sharp(buffer).png():sharp(buffer).webp({quality:83})).toFile(path.join(dir,file));
      }
    }
    await page.close();
    console.log('Captured',width);
  }
} finally {await browser.close();}
