import assert from 'node:assert/strict';
import {chromium, webkit} from 'playwright';

const base = process.env.BASE_URL || 'http://localhost:3000/?story=1';
for (const [engine,width,reduce] of [[chromium,1440,false],[chromium,390,true],[webkit,390,true],[webkit,390,false]]) {
  const browser = await engine.launch(engine === chromium ? {args:['--use-gl=angle','--use-angle=metal']} : {});
  try {
    const page = await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,colorScheme:'dark',reducedMotion:reduce?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    assert.equal(await page.locator('html').getAttribute('data-match'),'night');
    await page.getByText('Match settings',{exact:true}).click();
    const appearance=page.getByLabel('Appearance');
    await appearance.selectOption('day');
    const sound=page.getByRole('button',{name:/Crowd sound/});
    await sound.click();await page.locator('.match-settings button[aria-pressed=true]').waitFor();
    await sound.click();assert.equal(await sound.getAttribute('aria-pressed'),'false');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-match'),'day');
    const desk=page.getByRole('region',{name:'Mukwano match simulation'});
    await desk.scrollIntoViewIfNeeded();
    const step=desk.getByRole('button',{name:'Step',exact:true});
    await step.focus();await step.press('Enter');await step.press('Enter');await step.press('Enter');
    assert.equal(await desk.getByText('Approved',{exact:true}).count(),2);
    await desk.getByLabel('Official’s decision').selectOption('ordered');
    await desk.getByRole('button',{name:'Play',exact:true}).click();
    await desk.getByRole('button',{name:'Pause',exact:true}).click();
    await desk.getByLabel('Official’s decision').selectOption('together');
    await desk.getByLabel('Official’s decision').selectOption('ordered');
    await step.click();
    await desk.getByText('In queue',{exact:true}).waitFor();
    await page.getByText('Match settings',{exact:true}).click();
    await appearance.selectOption('night');
    assert.equal(await desk.getByText('In queue',{exact:true}).count(),1);
    await step.click();await step.click();
    await desk.getByText('Held',{exact:true}).waitFor();
    await page.locator('#home-end').scrollIntoViewIfNeeded();
    if (reduce) {
      await page.waitForFunction(()=>document.querySelector('[data-shot-still] img.still-in')?.currentSrc.includes('night'));
    } else {
      await page.waitForFunction(()=>window.__matchLight?.towers.every(n=>n>0.99));
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,reduce?'reduced motion':'live','passed');
  } finally {await browser.close();}
}
