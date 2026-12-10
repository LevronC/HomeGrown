import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=metal']});
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"no-preference"});
page.on('pageerror',e=>console.log('ERROR',e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,400));});
await page.goto('http://127.0.0.1:3111');await page.waitForTimeout(5000);
for(const [name,t] of [['kween',0],['arc',.24],['florida',.39],['volusia',.55],['deland',.69]]){
 await page.evaluate(p=>window.scrollTo(0,p*(document.getElementById('pre-match').offsetHeight-innerHeight)),t);await page.waitForTimeout(1500);await page.screenshot({path:`.cache/${name}.png`});
 console.log(name,await page.evaluate(()=>({motion:matchMedia('(prefers-reduced-motion:reduce)').matches,host:document.querySelector('[data-map]')?.outerHTML.slice(0,500),map:!!window.__descentMap,canvas:document.querySelectorAll('canvas').length,center:window.__descentMap?.getCenter(),zoom:window.__descentMap?.getZoom()})));
}
await browser.close();
