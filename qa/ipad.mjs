import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';

const {server,url}=await preview();
let browser;
try {
  browser=process.env.IPAD_WEBKIT
    ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  for(const [width,height] of [[1194,834],[1024,768],[1366,1024],[820,1180],[744,1133]]){
    const wide=width>1000;
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
      userAgent:width===1194?'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'});
    p.setDefaultTimeout(process.env.IPAD_WEBKIT?20000:4500);
    if(width!==1194) await p.addInitScript(()=>{
      Object.defineProperty(navigator,'platform',{get:()=>'MacIntel'});
      Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});
    });
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const box=s=>p.locator(s).first().boundingBox();
    const circle=async(selector,size)=>{
      const r=await box(selector);
      assert(Math.abs(r.width-size)<1 && Math.abs(r.height-size)<1 && Math.abs(r.width-r.height)<0.1,selector);
      assert.equal(await p.locator(selector).first().evaluate(e=>getComputedStyle(e).borderRadius),'50%');
    };
    const settings=async trigger=>{
      await circle(trigger,96);
      await p.locator(trigger).first().tap();
      await p.waitForTimeout(1100);
      await circle('.sg-head button',72);
      const r=await box('.sg-body');
      assert(r.width>=560 && r.y+r.height<=height+1);
      assert(await p.locator('.sg-body').first().evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      assert(await p.locator('.sg-body').first().evaluate(body=>{
        const bounds=body.getBoundingClientRect();
        return [...body.querySelectorAll('.lg-tab:not([inert]),.sg-chip-lb,.lg-switch')].every(el=>{
          const rect=el.getBoundingClientRect();
          return rect.left>=bounds.left-1 && rect.right<=bounds.right+1 && (el.matches('.lg-switch') || el.scrollWidth<=el.clientWidth+1);
        });
      }), '设置选项不得超出面板或截断');
      await p.locator('.sg-head button').first().tap();
      await p.waitForTimeout(500);
      assert.equal(await p.locator('#settingsPanel').getAttribute('aria-hidden'),'true');
    };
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
      if(wide && file==='index.html'){
        await settings('.lpf-setbtn');
        await p.locator('.lpf-searchbtn').first().tap();
        const input=p.locator('.lpf-searchbox input');
        await input.fill('首钢');
        await p.waitForTimeout(450);
        assert.equal((await box('.lpf-searchbtn')).height,96);
        await p.locator('.lpf-result').first().waitFor();
        await p.keyboard.press('Escape');
        await p.locator('.lpf-searchbox[data-open="false"]').first().waitFor();
      }
      for(const opening of [true,false]){
        await toggle.tap();
        await p.waitForTimeout(125);
        await check();
        await p.waitForTimeout(460);
        await check();
        await circle(wide?'.lpf-collapse':'#sbMenuBtn',wide?96:88);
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
      await settings('.m-setfab');
      await p.tap('#mSearchBtn');
      assert.equal((await box('#mSearch')).height,96);
      await p.keyboard.press('Escape');
      assert.equal((await box('.m-botnav__host .lg-segmented')).height,128);
      assert((await box('.pv-foot')).y+(await box('.pv-foot')).height<=(await box('.m-botnav')).y);
    }
    assert.deepEqual(errors,[]);
    await p.close();
  }
} finally {await browser?.close();server.close()}
