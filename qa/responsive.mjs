import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from './server.mjs';
const {server,url}=await preview();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
  for(const mode of ['side','bottom']){
    const p=await browser.newPage({viewport:{width:393,height:852},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>localStorage.setItem('lpf.sb.collapsed','1'));
    await p.goto(url+'?nav='+mode);
    await p.evaluate(()=>document.fonts.ready);
    if(mode==='side'){
      await p.tap('#sbMenuBtn');
      await p.locator('.sidebar.open .sb-link').first().waitFor();
      await p.keyboard.press('Escape');
      await p.locator('.sidebar.open').waitFor({state:'hidden'});
    }
    for(const [width,height] of [[320,568],[393,852],[480,580],[540,590],[768,1024],[667,375],[844,390],[1000,700],[1001,700],[1366,600],[1920,800],[2560,1080],[393,852]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(650);
      const layout=await p.evaluate(()=>{
        const rect=s=>document.querySelector(s)?.getBoundingClientRect();
        const foot=rect('.pv-foot'), bottom=rect('#mBotnav'), nav=rect('.lpf-root');
        const rows=[...document.querySelectorAll('.pv-line')].map(n=>n.getBoundingClientRect());
        const bars=[...document.querySelectorAll('.pv-bar')].map(n=>n.getBoundingClientRect());
        return {
          width:document.documentElement.scrollWidth,
          foot:foot.bottom,
          bar:bottom?.width?bottom.y:0,
          menu:!!rect('#sbMenuBtn')?.width,
          rail:!!nav?.width,
          clear:(!nav?.width||nav.right<=rows[0].x)&&bars.every(b=>b.bottom<=foot.y+1)&&
            rows.every((r,i)=>r.bottom<=(rows[i+1]?.y??foot.y)+1),
        };
      });
      const context=JSON.stringify({mode,width,height,layout});
      const bottom=mode==='bottom'&&width<=1000;
      assert.equal(layout.menu,!bottom&&width<=1000,context);
      assert.equal(layout.rail,width>1000,context);
      assert.equal(!!layout.bar,bottom,context);
      assert(layout.width<=width+1 && layout.foot<=(layout.bar||height)+1 && layout.clear,context);
    }
    if(mode==='side'){
      await p.tap('#sbMenuBtn');
      await p.locator('.sidebar .sb-brand').first().waitFor();
      await p.locator('.sidebar .sb-link[href*="urban.html"]').first().tap();
      await p.waitForURL('**/category/urban.html');
    }else{
      await p.tap('#mSearchBtn');
      await p.setViewportSize({width:1200,height:800});
      await p.locator('.ms-dialog').waitFor({state:'hidden'});
    }
    assert.deepEqual(errors,[]);
    await p.close();
    console.log(mode,'responsive OK');
  }
} finally {await browser?.close();server.close()}
