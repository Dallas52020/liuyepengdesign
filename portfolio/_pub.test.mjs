import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {run} from './_pub.mjs';

const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const base='b'.repeat(40), next='c'.repeat(40), commit='d'.repeat(40);
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'portfolio-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.cpSync(new URL('./site-dist/',import.meta.url),dir,{recursive:true});
  const remote=[];
  for(const p of fs.readdirSync(dir,{recursive:true})){
    const full=path.join(dir,p);
    if(fs.statSync(full).isFile())remote.push({path:p.replaceAll('\\','/'),type:'blob',mode:'100644',sha:hash(fs.readFileSync(full))});
  }
  const opt={head:'a'.repeat(40),writes:[],remote};
  async function api(method,url,body){
    if(method!=='GET') opt.writes.push(url);
    if(url==='/ref/heads/main') return {object:{sha:opt.head}};
    if(url.startsWith('/commits/')) return {tree:{sha:base}};
    if(url.startsWith('/trees/')){
      const sha=url.split('/')[2].split('?')[0];
      return {sha,truncated:!!opt.truncated,tree:sha===base?remote:opt.output};
    }
    if(url==='/blobs')return {sha:hash(Buffer.from(body.content,'base64'))};
    if(url==='/trees'){
      assert.equal(body.base_tree,base);
      opt.changes=body.tree;
      const merged=new Map(remote.map(x=>[x.path,x]));
      for(const x of body.tree)merged.set(x.path,x);
      if(opt.drop)merged.delete(opt.drop);
      opt.output=[...merged.values()];
      return {sha:next};
    }
    if(url==='/commits'){
      assert.deepEqual(body.parents,[opt.head]);
      if(opt.race)opt.head='f'.repeat(40);
      return {sha:commit};
    }
    assert.equal(method,'PATCH');
    assert.equal(url,'/refs/heads/main');
    assert.deepEqual(body,{sha:commit,force:false});
    return {object:body};
  }
  opt.write=(p,v='changed')=>fs.writeFileSync(path.join(dir,p),v);
  opt.remove=p=>fs.rmSync(path.join(dir,p));
  opt.preview=()=>run(['旧命令'],dir,api,()=>{});
  opt.apply=code=>run(['--apply',code,'测试'],dir,api,()=>{});
  return opt;
}
test('相同版本无写入',async t=>{
 const f=fixture(t);assert.equal(await f.preview(),undefined);assert.deepEqual(f.writes,[]);
});
test('漏拷 CNAME 和字符云时保留原文件，只提交两个变更',async t=>{
 const f=fixture(t);f.remove('CNAME');f.remove('styles/ascii-cloud.html');f.write('index.html');f.write('new.html');
 const code=await f.preview();assert.deepEqual(f.writes,[]);await f.apply(code);
 assert.deepEqual(f.changes.map(c=>c.path),['index.html','new.html']);
 for(const p of ['CNAME','styles/ascii-cloud.html'])assert.deepEqual(f.output.find(x=>x.path===p),f.remote.find(x=>x.path===p));
 assert.equal(f.writes.at(-1),'/refs/heads/main');
});
for(const [name,action,err] of [
 ['清单截断',f=>f.truncated=true,/不完整/],
 ['域名变更',f=>f.write('CNAME'),/域名/],
 ['缺少首页',f=>f.remove('index.html'),/首页/],
 ['空首页',f=>f.write('index.html',''),/空文件/],
 ['本地变更',f=>f.write('index.html','second'),/确认码/],
 ['远端变更',f=>f.head='e'.repeat(40),/确认码/],
 ['合成结果误删',f=>f.drop='CNAME',/意外改变/],
 ['提交期间远端更新',f=>f.race=true,/远端版本/]
])test(name,async t=>{
 const f=fixture(t);f.write('index.html');const code=await f.preview();action(f);
 await assert.rejects(f.apply(code),err);
 assert(!f.writes.includes('/refs/heads/main'));
 if(!f.race&&!f.drop)assert.deepEqual(f.writes,[]);
});
