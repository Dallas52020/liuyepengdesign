import fs from 'node:fs';
import path from 'node:path';
export function report(out,data){
  const {checks,shots,errors,missing,browser}=data;
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const list=items=>items.map(x=>'<li>'+esc(x)+'</li>').join('');
  const groups=[...new Set(shots.map(s=>s.title))];
  const cards=groups.map((title,i)=>`<section id="s${i}"><h2>${title}</h2><div class="grid">${shots.filter(s=>s.title===title).map(s=>`<figure><figcaption>${s.label} · ${s.width} × ${s.height}</figcaption><a href="#${s.name}"><img id="${s.name}" loading="lazy" alt="${s.label}${title}" src="data:image/jpeg;base64,${fs.readFileSync(path.join(out,s.name)).toString('base64')}"></a></figure>`).join('')}</div></section>`).join('');
  fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>作品集 · 发布前检查</title>
<style>*{box-sizing:border-box}body{max-width:1280px;margin:auto;background:#f7f7f2;color:#192820;padding:4vw;font:16px/1.7 system-ui}h1{letter-spacing:-.04em;font-size:clamp(30px,5vw,60px);margin:.25em 0}header{border-top:5px solid;padding-top:18px}small,figcaption{color:#466354}strong{color:${errors.length?'#ae3921':'#126348'}}nav{display:flex;flex-wrap:wrap;gap:18px}a{color:inherit;text-underline-offset:5px}section,details{border-top:1px solid #b9c5bb;margin-top:26px;padding:14px 0}.grid{display:flex;gap:22px;flex-wrap:wrap}figure{flex:1 1 205px;margin:0;max-width:100%}figure:has(img:target){flex-basis:100%}img{width:100%;max-width:100%;display:block;margin-top:8px;box-shadow:0 3px 14px #182c2014}img:target{width:auto;max-height:93vh}summary{cursor:pointer}li{overflow-wrap:anywhere}</style>
<header><small>LIU YEPENG　/　PORTFOLIO　　 Chromium ${browser}</small><h1>作品集发布前检查</h1>
<strong>${checks.length} 项通过　·　${errors.length} 项异常　·　${missing.length} 个已知缺失路径</strong>
<p>以本地发布目录为准。页面检查覆盖 HTTP 状态、标题和静态引用。下方 ${shots.length} 张截图来自浏览器模拟视口，点击可放大。手机搜索检查展开、输入和收起，桌面另检查首钢项目搜索结果。</p>
<nav>${groups.map((g,i)=>'<a href="#s'+i+'">'+g+'</a>').join('')}</nav></header>
${errors.length?'<details open><summary>需复核</summary><ul>'+list(errors)+'</ul></details>':''}
${cards}<details><summary>已知缺失路径 · ${missing.length}</summary><ul>${list(missing)}</ul></details>
<details><summary>通过项目 · ${checks.length}</summary><ul>${list(checks)}</ul></details><a href="#">返回顶部</a></html>`);
}
