import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const out=fileURLToPath(new URL('../preview-report/',import.meta.url));
fs.mkdirSync(out,{recursive:true});
const {server,url}=await preview();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  for(const width of [393,360,430]){
    const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:width===430?'reduce':'no-preference'});
    page.setDefaultTimeout(5500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const client=await page.context().newCDPSession(page);
    const slot=(width-24)/5;
    const x=n=>12+slot*(n+.5);
    const touch=(type,xx,y=808)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:xx==null?[]:[{x:xx,y}]});
    const selected=async label=>{
      await page.locator('.m-tabwrap .lg-tab[role=radio][aria-checked=true]').filter({hasText:label}).waitFor();
      const box=await page.locator('#mBotnav').boundingBox();
      assert.deepEqual([box.x,box.y,box.width,box.height],[12,776,width-24,64]);
      assert.equal(await page.locator('#lpf-chroma').count(),1);
    };
    async function open(path,label){
      await page.goto(url+path+'?nav=bottom');
      await selected(label);
      await page.waitForTimeout(300);
    }
    await open('project/shougang-urban-renewal.html','建筑');
    await page.touchscreen.tap(x(1),808);
    await page.waitForURL(url+'category/urban.html');
    await selected('建筑');
    await open('project/arcteryx-retail.html','展示');
    await open('project/ai-workshop.html','研究');
    await open('index.html','首页');
    await touch('touchStart',x(0));
    await touch('touchMove',x(0)+4);
    assert.equal(await page.locator('.m-tabwrap.is-dragging').count(),0);
    for(const n of [.4,1,1.5,2,3,4]){
      await touch('touchMove',x(n));
      if(![2,4].includes(n))continue;
      await page.locator('.m-tabwrap.is-dragging').waitFor();
      await page.waitForTimeout(390);
      const r=await page.locator('.m-tabwrap .lg-segmented[role=radiogroup] .lg-tab-lens').boundingBox();
      assert(Math.abs(r.x+r.width/2-x(n))<1.5,'镜片中心偏移');
    }
    await touch('touchCancel');
    await page.waitForTimeout(350);
    await selected('首页');
    assert.equal(await page.locator('.is-dragging,.is-releasing').count(),0);
    await touch('touchStart',x(0));
    await touch('touchMove',x(2));
    await touch('touchMove',x(3),700);
    await touch('touchEnd');
    await page.waitForTimeout(400);
    await selected('首页');
    await touch('touchStart',x(0));
    await touch('touchMove',x(1));
    await touch('touchMove',x(2));
    await touch('touchEnd');
    await page.waitForURL(url+'category/retail.html');
    await selected('展示');
    await page.goBack();
    await selected('首页');
    await page.evaluate(()=>document.documentElement.classList.add('glass-dark'));
    await page.waitForTimeout(500);
    await page.screenshot({path:out+'nav-dark-'+width+'.png',clip:{x:0,y:745,width,height:107}});
    if(width!==430){
      // 同一帧中连续激活两个入口，确认只保留最后一个目的地。
      await page.evaluate(()=>{
        const tabs=document.querySelectorAll('#mBotnav [role=radio]');
        tabs[1].click();
        tabs[4].click();
      });
      await page.waitForURL(url+'contact.html');
      await selected('联系');
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(width,'px 底栏验收通过');
  }
} finally {await browser?.close();server.close()}
