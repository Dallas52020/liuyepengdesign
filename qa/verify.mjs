import {report} from './report.mjs';
import {chromium} from 'playwright';
import {preview} from './server.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../preview-report/',import.meta.url));
fs.mkdirSync(out,{recursive:true});
const known=new Set(JSON.parse(fs.readFileSync(new URL('known.json',import.meta.url))));
const missing=new Set(), errors=new Set(), shots=[], checks=[];
const browser=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
const {url,files,server}=await preview().catch(async e=>{await browser.close();throw e});
const html=[...files].filter(f=>f.endsWith('.html'));
const record=f=>{if(!files.has(f)) (known.has(f)?missing:errors).add(f)};
async function test(label,fn){
  try{await fn();checks.push(label)}
  catch(e){errors.add(label+' '+e.message.split('\n')[0])}
}
try{
  for(const f of html){
    await test(f,async()=>{
      const r=await fetch(url+f);assert.equal(r.status,200);
      const body=await r.text();assert.match(body,/<title>.+<\/title>/i);
      for(const [,v] of body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').matchAll(/\s(?:href|src)=["']([^"']+)["']/gi)){
        if(v.includes('${'))continue;
        const u=new URL(v,url+f);
        if(u.origin===new URL(url).origin)record(decodeURIComponent(u.pathname.slice(1))||'index.html');
      }
    });
  }
  await Promise.all([
    ['desktop','桌面',1440,900,false],['tablet','平板',768,1024,false],
    ['default','手机默认',393,852,false],['mobile','手机底栏',393,852,true],['small','小屏底栏',360,800,true]
  ].map(async ([id,label,width,height,bottom])=>{
    const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<900,locale:'zh-CN'});
    page.setDefaultTimeout(8500);
    page.on('pageerror',e=>errors.add(label+' '+e.message.slice(0,130)));
    page.on('response',r=>{if(r.status()>=400 && r.url().startsWith(url)){
      const f=decodeURIComponent(new URL(r.url()).pathname.slice(1));if(r.status()===404&&known.has(f))missing.add(f);else errors.add(r.status()+' '+f);
    }});
    async function visit(f){
      await page.goto(url+f+(bottom?'?nav=bottom':''),{timeout:18000});
      await page.evaluate(()=>document.fonts.ready);
      if(bottom)await page.locator('.m-setfab').waitFor();
      await page.waitForTimeout(600);
    }
    async function capture(key,title){
      const name=id+'-'+key+'.jpg';
      await page.screenshot({path:path.join(out,name),type:'jpeg',quality:86,animations:'disabled',timeout:12000});
      shots.push({name,label,title,width,height});
    }
    const routes=[['home','首页','index.html'],['category','建筑分类','category/urban.html'],['project','首钢项目','project/shougang-urban-renewal.html'],['contact','联系','contact.html']];
    for(const [key,title,f] of routes){
      await test(label+title,async()=>{
        await visit(f);await capture(key,title);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'横向溢出');
        if(bottom){
          const rect=await page.locator('#mBotnav').boundingBox();
          assert(rect && rect.y+rect.height<=height+1 && rect.y>height-110,'底栏位置');
          for(const text of ['首页','建筑','展示','研究','联系'])assert(await page.locator('.m-tab-face').getByText(text,{exact:true}).first().isVisible(),'底栏 '+text);
        }
      });
    }
    if(bottom||id==='desktop'){
      await test(label+'搜索开合',async()=>{
        await visit('index.html');
        for(let i=0;i<2;i++){
          await page.locator(bottom?'#mSearchBtn':'.lpf-searchbtn').first().click();
          const input=page.locator(bottom?'#mSearchInput':'.lpf-search input').first();
          await input.fill('首钢');await page.waitForTimeout(450);
          if(!bottom)await page.locator('.lpf-result[href*="shougang"]').first().waitFor();
          if(!i)await capture('search','搜索');
          await page.keyboard.press('Escape');await page.waitForTimeout(600);
          await page.locator(bottom?'#mSearch[data-open="false"]':'.lpf-searchbtn').first().waitFor();
        }
      });
      await test(label+'设置开合',async()=>{
        await visit('index.html');
        await page.locator(bottom?'.m-setfab':'.lpf-setbtn:visible').first().click();
        await page.locator('#settingsPanel[aria-hidden="false"] .sg-panel').waitFor();
        await page.waitForTimeout(450);await capture('settings','设置');
        await page.keyboard.press('Escape');
        await page.locator('#settingsPanel[aria-hidden="true"]').waitFor({state:'attached'});
      });
    }
    if(bottom)await test(label+'五项跳转',async()=>{
      await visit('index.html');
      for(const [title,f] of [['建筑','category/urban.html'],['展示','category/retail.html'],['研究','category/research.html'],['联系','contact.html'],['首页','index.html']]){
        await page.locator('.m-tab-face').getByText(title,{exact:true}).first().tap();
        await page.waitForURL(url+f,{timeout:6000});await page.locator('.m-setfab').waitFor();
      }
    });
    await page.close();
  }));
}finally{await browser.close();server.close()}
const order=['desktop','tablet','default','mobile','small'];
shots.sort((a,b)=>order.indexOf(a.name.split('-')[0])-order.indexOf(b.name.split('-')[0]));
const data={browser:browser.version(),checks,shots,errors:[...errors],missing:[...missing].sort()};
fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(data,null,2));
report(out,data);
console.log(checks.length,'通过',shots.length,'截图',missing.size,'已知缺项',data.errors);
if(errors.size)process.exitCode=1;
