// Fingerprint the homepage's local scripts and styles before staging a release.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const root = new URL('../portfolio/',import.meta.url);
const file = new URL('index.html',root);
const original = readFileSync(file,'utf8');
const fingerprint = names => {
  const hash=createHash('sha256');
  for(const name of names) hash.update(readFileSync(new URL(name,root)));
  return hash.digest().readUIntBE(0,6);
};
// nav.js passes its own query to the two lazy-loaded bundles.
const lazy = ['js/nav.js','js/nav-glass.js','js/settings-glass.js'];
let html=original.replace(/((?:src|href)=")((?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=[\w.-]+)?"/g,
  (_,prefix,name)=>prefix+name+'?v='+fingerprint(name===lazy[0]?lazy:[name])+'"');
html=html.replace(/ data-build="[0-9a-f]+"/,'');
const id=createHash('sha256').update(html).digest('hex').slice(0,10);
html=html.replace('<html ','<html data-build="'+id+'" ');
if(original!==html)writeFileSync(file,html);
