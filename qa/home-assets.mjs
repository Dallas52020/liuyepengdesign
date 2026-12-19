// Run after page generation. Only the main site uses this settings/navigation shell.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const root=new URL('../portfolio/',import.meta.url);
const pages=['index.html','about.html','contact.html','admin.html','album.html'];
for(const dir of ['category','project']){
  const entries=readdirSync(new URL(dir+'/',root)).filter(f=>f.endsWith('.html')).sort();
  pages.push(...entries.map(f=>dir+'/'+f));
}
const lazy={
  'js/nav.js':['js/nav-glass.js','js/settings-glass.js'],
  'js/m-shell.js':['js/tabbar.js']
};
function fingerprint(name){
  const hash=createHash('sha256');
  for(const dep of [name,...(lazy[name]||[])]) hash.update(readFileSync(new URL(dep,root)));
  return hash.digest().readUIntBE(0,6);
}
const build=createHash('sha256');
const staged=pages.map(path=>{
  const file=new URL(path,root);
  const original=readFileSync(file,'utf8');
  const html=original.replace(/ data-build="[0-9a-f]+"/,'').replace(
    /((?:src|href)=")((?:\.\.\/)?(?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=[\w.-]+)?"/g,
    (_,prefix,name)=>prefix+name+'?v='+fingerprint(name.replace(/^\.\.\//,''))+'"');
  build.update(path).update(html);
  return {original,file,html};
});
const id=build.digest('hex').slice(0,10);
for(const {original,file,html} of staged){
  const result=html.replace('<html ','<html data-build="'+id+'" ');
  if(!result.includes('data-build="'+id+'"')) throw Error(file.href);
  if(original!==result) writeFileSync(file,result);
}
console.log('Site build',id,staged.length,'pages');
