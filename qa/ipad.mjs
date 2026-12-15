import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';

const {server,url}=await preview();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  for(const [width,height] of [[1194,834],[1024,768],[1366,1024],[820,1180],[744,1133]]){
    const wide=width>1000;
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
      userAgent:width===1194?'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'});
    p.setDefaultTimeout(4500);
    if(width!==1194) await p.addInitScript(()=>{
      Object.defineProperty(navigator,'platform',{get:()=>'MacIntel'});
      Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});
    });
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const box=s=>p.locator(s).first().boundingBox();
    for(const [file,selector] of [['index.html','.pv-l2'],['category/urban.html','.cat-cards'],['project/shougang-urban-renewal.html','.project-hero, main.sub-main'],['contact.html','.contact-email']]){
      await p.goto(url+file);
      const toggle=p.locator(wide?'.lpf-collapse':'#sbMenuBtn').first();
      await toggle.waitFor();
      await p.evaluate(()=>document.fonts.ready);
      await p.waitForTimeout(750);
      const target=p.locator(selector).first();
      const before=await target.boundingBox();
      assert(before && before.width>0,file);
      const check=async()=>{
        const now=await target.boundingBox();
        assert.deepEqual([now.x,now.width],[before.x,before.width],width+' '+file);
        assert.equal(now.y,before.y);
      };
      const panel=wide?'.lpf-panel':'.sidebar';
      if(wide) {
        assert.equal((await box(panel)).width,144);
        assert.equal((await box('.lpf-searchbox')).width,96);
        assert.equal((await box('.lpf-row')).height,96);
      } else assert.equal((await box('#sbMenuBtn')).width,88);
      for(const opening of [true,false]){
        await toggle.tap();
        await p.waitForTimeout(125);
        await check();
        await p.waitForTimeout(460);
        await check();
        if(opening){
          const r=await box(panel);
          assert.equal(r.width,wide?576:640);
          assert(r.x>=0 && r.y>=0 && r.y+r.height<=height+1);
          const last=p.locator(wide?'.lpf-row':'.sidebar .sb-link').last();
          await last.scrollIntoViewIfNeeded();
          const end=await last.boundingBox();
          assert(end.y+end.height<=height+1);
        }
      }
      console.log(width,file,before.x,before.width,'stable');
    }
    if(!wide){
      await p.goto(url+'?nav=bottom');
      await p.locator('.m-tab-face').first().waitFor();
      assert.equal((await box('.m-botnav__host .lg-segmented')).height,128);
      assert((await box('.pv-foot')).y+(await box('.pv-foot')).height<=(await box('.m-botnav')).y);
    }
    assert.deepEqual(errors,[]);
    await p.close();
  }
} finally {await browser?.close();server.close()}
