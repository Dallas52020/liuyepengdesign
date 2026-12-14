import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';

const {server,url}=await preview();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  for(const width of [393,1280]){
    const mobile=width===393;
    const page=await browser.newPage({viewport:{width,height:820},isMobile:mobile,hasTouch:mobile});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const open=async()=>{
      await page.locator(mobile?'.m-setfab':'.lpf-setbtn:visible').first().click();
      await page.locator('.sg-head button:focus').waitFor();
    };
    const toggle=name=>page.locator('.sg-panel').getByRole('switch',{name,exact:true}).click();
    const theme=()=>page.evaluate(()=>['site-dark','glass-dark'].map(c=>document.documentElement.classList.contains(c)));
    const suffix=mobile?'?nav=bottom':'';
    await page.goto(url+suffix);
    assert.deepEqual(await theme(),[false,false]);
    await open();
    await toggle('全站深色模式');
    assert.deepEqual(await theme(),[true,true]);
    await toggle('全站深色模式');
    assert.deepEqual(await theme(),[false,false]);
    await toggle('深色玻璃');
    assert.deepEqual(await theme(),[false,true]);
    await toggle('全站深色模式');
    await page.keyboard.press('Escape');
    for(const f of ['index.html','category/urban.html','project/shougang-urban-renewal.html','category/archive.html','contact.html','about.html','studio/index.html']){
      await page.goto(url+f+suffix);
      assert(await page.evaluate(()=>document.documentElement.classList.contains('site-dark')),f);
      const colors=await page.evaluate(()=>{
        const style=getComputedStyle(document.body);
        return [style.color,style.backgroundColor].map(c=>Number(c.match(/\d+/)[0]));
      });
      assert(colors[0]>210 && colors[1]<60,f+' '+colors);
      assert(await page.evaluate(()=>[...document.images].every(img=>getComputedStyle(img).filter==='none')),f);
    }
    await page.goto(url+suffix);
    await open();
    await toggle('全站深色模式');
    assert.deepEqual(await theme(),[false,true]);
    await page.keyboard.press('Escape');
    if(!mobile){
      await page.locator('.lpf-searchbtn').first().click();
      await page.locator('.lpf-search input').first().fill('首钢');
      await page.locator('.lpf-result').first().click();
      await page.waitForURL('**/project/shougang-urban-renewal.html');
    }
    assert.deepEqual(errors,[]);
    console.log(width,'px theme OK');
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
