import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';

const {server,url}=await preview();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  for(const [width,file] of [[360,'index.html'],[393,'category/urban.html'],[430,'contact.html']]){
    const page=await browser.newPage({viewport:{width,height:800},hasTouch:true,isMobile:true,
      reducedMotion:width===430?'reduce':'no-preference'});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url+file+'?nav=bottom');
    if(width===430) await page.evaluate(()=>document.documentElement.classList.add('glass-dark'));
    const input=page.locator('#mSearchInput');
    const links=page.locator('.ms-list a');
    const status=page.locator('.ms-sheet [role=status]');
    await page.tap('#mSearchBtn');
    assert(await input.evaluate(e=>e===document.activeElement));
    await input.fill('海洋馆');
    assert.equal(await links.count(),0);
    assert.match(await status.innerText(),/没有找到/);
    await page.getByRole('button',{name:'建筑',exact:true}).first().tap();
    assert.equal(await input.inputValue(),'建筑');
    assert(await links.count()>1);
    await page.setViewportSize({width,height:360});
    await links.last().scrollIntoViewIfNeeded();
    const last=await links.last().boundingBox();
    assert(last.y+last.height<=360);
    await page.tap('.ms-clear');
    assert.equal(await input.inputValue(),'');
    assert.equal(await links.count(),0);
    await input.fill('深圳 地铁');
    assert.match(await links.first().innerText(),/深圳/);
    await page.tap('#mSearchClose');
    await page.tap('#mSearchBtn');
    assert.equal(await input.inputValue(),'');
    await input.fill('首钢');
    await input.dispatchEvent('keydown',{key:'Enter',isComposing:true});
    assert.equal(page.url(),url+file+'?nav=bottom');
    if(width===360) await input.press('Enter');
    else await links.first().tap();
    await page.waitForURL('**/project/shougang-urban-renewal.html');
    await page.tap('#mSearchBtn');
    await input.fill('ＦＩＧＵＲＥ');
    assert.match(await links.first().innerText(),/Figure/);
    await input.press('Escape');
    await page.locator('#mSearch[data-open="false"]').waitFor();
    assert.deepEqual(errors,[]);
    console.log(width,'px mobile search OK');
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
