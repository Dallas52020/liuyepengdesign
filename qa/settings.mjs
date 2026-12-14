import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';

const {server,url}=await preview();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  for(const [width,height] of [[360,520],[393,852],[1280,720]]){
    const mobile=width<1000;
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
      reducedMotion:width===360?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4500);
    const trigger=page.locator(mobile?'.m-setfab':'.lpf-setbtn:visible').first();
    const panel=page.locator('.sg-panel');
    const apply=panel.locator('.sg-apply');
    const chip=name=>panel.locator('.sg-chip').filter({hasText:name});
    const open=async()=>{
      await trigger.click();
      await panel.locator('.sg-head button:focus').waitFor();
      await page.waitForTimeout(450);
    };
    await page.goto(url+(mobile?'?nav=bottom':''));
    await open();
    const active=await panel.locator('button[role="radio"][aria-checked="true"]').allTextContents();
    assert.deepEqual(active.slice(0,2),['第二版','悬浮']);
    assert(await panel.locator('.sg-body').evaluate(body=>{
      const r=body.getBoundingClientRect();
      return [...body.querySelectorAll('button[role=radio]')].every(el=>{
        const b=el.getBoundingClientRect();
        return b.left>=r.left && b.right<=r.right+1;
      });
    }));
    await chip('米白').click();
    assert(await apply.isEnabled());
    assert.notEqual(await page.locator('html').getAttribute('data-bg'),'warm');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement.matches('.m-setfab,.lpf-setbtn'));
    await open();
    assert(await apply.isDisabled());
    await chip('米白').click();
    await apply.click();
    assert.equal(await page.locator('html').getAttribute('data-bg'),'warm');
    await panel.getByRole('switch',{name:'深色玻璃'}).click();
    await page.locator('.sg-root[data-theme=dark]').waitFor();
    const log=panel.locator('.sg-entry').filter({hasText:'更新日志'});
    await log.click();
    await panel.locator('.sg-back:focus').click();
    await panel.locator('.sg-entry:focus').waitFor();
    await panel.locator('.sg-head button').click();
    await page.reload();
    await open();
    assert.equal(await chip('米白').getAttribute('aria-current'),'true');
    assert.equal(await page.locator('.sg-root').getAttribute('data-theme'),'dark');
    assert.deepEqual(errors,[]);
    console.log(width,'px settings OK');
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
