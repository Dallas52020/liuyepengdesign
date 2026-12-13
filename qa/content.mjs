import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {preview} from './server.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const b=await chromium.launch({executablePath:process.env.PREVIEW_CHROME||undefined});
const {server,url,files}=await preview();
const out=new URL('../preview-report/',import.meta.url);
fs.mkdirSync(out,{recursive:true});
const failed=[];
try{
  for (const width of [1440,393]){
    const phone=width<500;
    const p=await b.newPage({viewport:{width,height:phone?852:900},isMobile:phone,hasTouch:phone});
    p.setDefaultTimeout(7500);
    p.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
    p.on('pageerror',e=>failed.push(e.message));
    async function visit(f){await p.goto(url+f);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500)}
    async function shot(name){
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' 横向溢出');
      await p.screenshot({path:fileURLToPath(new URL(width+'-'+name+'.jpg',out)),type:'jpeg',quality:88,animations:'disabled'});
    }
    await visit('contact.html'+(phone?'?nav=bottom':''));
    const a=p.locator('.contact-email');
    assert.equal(await a.getAttribute('href'),'mailto:dallasliu2000@icloud.com');
    assert(await a.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return [r.left+3,r.right-3].every(x=>el.contains(document.elementFromPoint(x,r.top+r.height/2)));
    }),'邮箱被遮挡');
    assert.equal(await p.locator('.contact-social [href="#"]').count(),0);
    await shot('contact');
    await visit('studio/index.html');await shot('studio');
    await p.locator('.gallery a').first().click();
    await p.locator('#albumImage').evaluate(img=>img.decode());
    if(phone) await p.locator('.album-thumb').nth(1).tap();
    else await p.locator('#albumNext').click();
    assert.equal(await p.locator('#albumCount').textContent(),'2 / 2');
    await p.locator('#albumImage').evaluate(img=>img.decode());
    await shot('studio-album');
    await p.locator('#albumBack').click();
    await p.waitForURL('**/studio/index.html');
    await visit('project/future-ruins.html');await shot('text');
    await visit('project/shougang-urban-renewal.html');
    await p.locator('.project-hero-link').click();
    await p.locator('#albumImage').evaluate(img=>img.decode());
    await shot('album');
    await p.locator('#albumBack').click();await p.waitForURL('**/project/shougang-urban-renewal.html');
    await visit('index.html');
    await p.locator(phone?'.m-setfab':'.lpf-setbtn:visible').first().click();
    await p.locator('.sg-entry').filter({hasText:'意见反馈'}).click();
    await p.locator('.sg-area').fill('反馈测试');
    await p.getByText('打开邮件草稿',{exact:true}).filter({visible:true}).first().waitFor();
    await shot('feedback');
    // 仅验证草稿调用和表单保留，测试期间不启动外部邮件应用。
    await p.evaluate(()=>{window.portfolioFeedback.draft=(type,text)=>'预览：'+text});
    await p.locator('.sg-actions button').filter({hasText:'打开邮件草稿'}).click();
    await p.locator('.sg-ok').filter({hasText:'预览：反馈测试'}).waitFor();
    assert.equal(await p.locator('.sg-area').inputValue(),'反馈测试');
    await p.close();
  }
  const p=await b.newPage();
  await p.goto(url+'album.html');
  const albums=await p.evaluate(()=>window.ALBUMS);
  for(const [slug,list] of Object.entries(albums)){
    for (const img of list)assert(files.has(img.src),img.src);
    await p.goto(url+'album.html?slug='+slug);
    await p.evaluate(()=>Promise.all([...document.querySelectorAll('.album-thumb img')].map(img=>{img.loading='eager';return img.decode()})));
    await p.locator('#albumImage').evaluate(img=>img.decode());
    assert.equal(await p.locator('#albumImage').getAttribute('src'),list[0].src);
    if(list.length>1){
      await p.locator('#albumNext').click();
      assert.equal(await p.locator('#albumImage').getAttribute('src'),list[1].src);
    }
  }
  assert.deepEqual(failed,[]);
  console.log('桌面和手机内容检查通过，已检查图集',Object.keys(albums).length);
} finally {await b.close();server.close()}
