import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

function inventory(dir){
  const paths=fs.readdirSync(dir,{recursive:true}).sort();
  return paths.filter(p=>fs.statSync(path.join(dir,p)).isFile()).map(p=>[
    p,createHash('sha256').update(fs.readFileSync(path.join(dir,p))).digest('hex')
  ]);
}
function setup(t){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'sync-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const root=path.join(temp,'作品集 测试');
  const dist=path.join(root,'site-dist');
  fs.cpSync(new URL('./site-dist/',import.meta.url),root,{recursive:true});
  fs.copyFileSync(new URL('./_sync.mjs',import.meta.url),path.join(root,'_sync.mjs'));
  const run=(failure=false)=>{
    const r=spawnSync(process.execPath,[path.join(root,'_sync.mjs')],{cwd:temp,encoding:'utf8'});
    assert.equal(r.status,failure?1:0,r.stderr);
    assert(!fs.existsSync(path.join(temp,'site-dist')));
  };
  return {root,dist,run};
}
test('跨目录启动，自动重建完整镜像，重复执行内容一致',t=>{
  const {run,dist}=setup(t);
  run();
  assert.deepEqual(inventory(dist),inventory(path.join(import.meta.dirname,'site-dist')));
  const before=inventory(dist);run();assert.deepEqual(inventory(dist),before);
});
test('恢复丢失的域名文件，更新首页，保留额外文件',t=>{
  const {root,dist,run}=setup(t);run();
  fs.unlinkSync(path.join(dist,'CNAME'));
  fs.writeFileSync(path.join(dist,'extra.txt'),'keep');
  fs.writeFileSync(path.join(root,'index.html'),'updated');
  run();
  for(const [name,value] of [['CNAME','liuyepengdesign.cn'],['extra.txt','keep'],['index.html','updated']])
    assert.equal(fs.readFileSync(path.join(dist,name),'utf8'),value);
});
for (const [label,action] of [
  ['不同域名',(_,d)=>fs.writeFileSync(path.join(d,'CNAME'),'example.org')],
  ['缺少域名源文件',r=>fs.unlinkSync(path.join(r,'CNAME'))],
  ['缺少字符云',r=>fs.unlinkSync(path.join(r,'styles/ascii-cloud.html'))],
  ['同步任务冲突',r=>fs.mkdirSync(path.join(r,'.sync-work'))],
  ['复制中途路径冲突',r=>fs.mkdirSync(path.join(r,'css/style.css.tmp'))]
]) test(label+'时保留原镜像',t=>{
  const {root,dist,run}=setup(t);run();
  if(label==='复制中途路径冲突')fs.writeFileSync(path.join(dist,'css/style.css.tmp'),'keep');
  action(root,dist);
  const before=inventory(dist);
  fs.writeFileSync(path.join(root,'index.html'),'modified');
  run(true);assert.deepEqual(inventory(dist),before);
});
