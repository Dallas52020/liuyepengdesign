import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';

const {server,url}=await preview();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  const page=await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const el=s=>page.locator(s).first();
  const box=s=>el(s).boundingBox();
  for(const [width,height] of [[1024,540],[1440,900]]){
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:width===1024?'reduce':'no-preference'});
    await page.goto(url);
    await el('.lpf-searchbtn').click();
    await page.keyboard.press('Escape');
    for(const state of ['true','false']){
      await el('.lpf-root[data-expanded="'+state+'"]').waitFor();
      await page.waitForTimeout(550);
      const panel=await box('.lpf-panel');
      assert(panel.y+panel.height<=height && (await box('.lpf-searchbox')).y>=0);
      assert((await box('.pv-l3')).x>panel.x+panel.width);
      const brand=await box('.pv-studio');
      assert(brand.x+brand.width<=(await box('.lpf-setfab')).x);
      if(width===1024){
        const scroller=el('.lpf-scroll');
        await scroller.evaluate(e=>e.scrollTop=e.scrollHeight);
        const last=await page.locator('.lpf-row').last().boundingBox();
        assert(last.y+last.height<=panel.y+panel.height);
        await scroller.evaluate(e=>e.scrollTop=0);
      }
      if(state==='true') await el('.lpf-collapse').click();
    }
    if(width===1024) await el('.lpf-collapse').click();
  }
  const urban='.lpf-row[href*="urban.html"]';
  const move=async s=>{
    const r=await box(s);
    await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:8});
  };
  for(const cancel of [true,false]){
    await move('.lpf-row.is-active');
    await page.mouse.down();
    await move(urban);
    await el('.is-drag').waitFor();
    if(cancel) await page.keyboard.press('Escape');
    await page.mouse.up();
    if(cancel){
      await page.waitForTimeout(320);
      assert.equal(page.url(),url);
    }else await page.waitForURL('**/category/urban.html');
  }
  await el('.lpf-root[data-expanded="false"]').waitFor();
  await el('.lpf-collapse').click();
  await page.waitForTimeout(500);
  await el(urban).hover();
  await el('.lpf-fly').waitFor();
  await page.keyboard.press('Escape');
  await el('.lpf-fly').waitFor({state:'hidden'});
  await el('.lpf-collapse').click();
  await page.waitForTimeout(450);
  await el('.lpf-row').click();
  await el('.pv-head').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Desktop navigation OK');
} finally {
  await browser?.close();
  server.close();
}
