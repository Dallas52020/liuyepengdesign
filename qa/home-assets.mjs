// 在生成页面后、发布前运行。用资源内容生成版本号，包括导航按需加载的组件。
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const root = new URL('../portfolio/',import.meta.url);
const file = new URL('index.html',root);
const original = readFileSync(file,'utf8');
let html=original;
for(const group of [
  ['css/style.css','css/nav-float.css','js/nav-float.js','js/m-shell.js'],
  ['js/nav.js','js/nav-glass.js','js/settings-glass.js']
]){
  const hash=createHash('sha256');
  for(const name of group)hash.update(readFileSync(new URL(name,root)));
  const version=hash.digest().readUIntBE(0,6);
  for(const name of group){
    const re=new RegExp('("'+name.replaceAll('.','\\.')+'\\?v=)\\d+"','g');
    html=html.replace(re,(_,prefix)=>prefix+version+'"');
  }
}
if(original!==html)writeFileSync(file,html);
