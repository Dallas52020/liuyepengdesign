// 作品集发布：默认预览。仅向现有树叠加已确认的文件，永不删除。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root = path.dirname(fileURLToPath(import.meta.url));
const repo = 'Dallas52020/liuyepengdesign';
const ref = '/ref/heads/main';
const hash = (data) => createHash('sha256').update(data).digest('hex');
const valid = sha => {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('无效的 Git 对象编号');
  return sha;
};

async function github(method, endpoint, body) {
  const headers = {'User-Agent':'portfolio-publisher','Content-Type':'application/json'};
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = 'Bearer ' + token;
  if (!token && method !== 'GET') throw Error('发布需要 GITHUB_TOKEN');
  const res = await fetch('https://api.github.com/repos/'+repo+'/git'+endpoint,{
    method,headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(45000)
  });
  if (!res.ok) throw Error(method+' '+endpoint+' HTTP '+res.status);
  return res.json();
}

function snapshot(dir, prefix='', files=new Map()) {
  if (!fs.lstatSync(dir).isDirectory()) throw Error('发布目录无效');
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    const name = prefix+e.name;
    const file = path.join(dir,e.name);
    if (/^[.]|^_gh|[\\\x00-\x1f]/i.test(e.name) || /^node_modules$/i.test(e.name))
      throw Error('非站点路径 '+name);
    if (e.isDirectory()) snapshot(file,name+'/',files);
    else {
      if (!e.isFile()) throw Error('拒绝链接或特殊文件 '+name);
      const bytes=fs.readFileSync(file);
      if (!bytes.length) throw Error('空文件 '+name);
      const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
      files.set(name,{sha,bytes});
    }
  }
  return files;
}

export async function run(args, dir=path.join(root,'site-dist'), api=github, log=console.log) {
  const apply=args[0]==='--apply';
  if (apply && (args.length!==3 || !args[2].trim())) throw Error('用法：--apply <确认码> "提交说明"');
  const files=snapshot(dir);
  if (!files.has('index.html')) throw Error('缺少首页');
  const readHead=async()=>valid((await api('GET',ref)).object.sha);
  const head=await readHead();
  const getTree=async sha=>{
    const r=await api('GET','/trees/'+sha+'?recursive=1');
    if (r.truncated!==false || r.sha!==sha || !Array.isArray(r.tree)) throw Error('远端清单不完整');
    return new Map(r.tree.map(item=>[item.path,item]));
  };
  const base=valid((await api('GET','/commits/'+head)).tree.sha);
  const remote=await getTree(base);
  if (!remote.has('index.html') || remote.get('CNAME')?.type!=='blob') throw Error('远端缺少首页或域名配置');
  const changes=[],keep=[];
  for (const [name,t] of remote) {
    if (t.type!=='tree' && !files.has(name)) keep.push(name);
  }
  for (const name of [...files.keys()].sort()) {
    const old=remote.get(name), {sha}=files.get(name);
    for (let parent=path.posix.dirname(name); parent!=='.'; parent=path.posix.dirname(parent)) {
      if (remote.has(parent) && remote.get(parent).type!=='tree') throw Error('路径冲突 '+parent);
    }
    if (old && (old.type!=='blob'||!['100644','100755'].includes(old.mode))) throw Error('路径冲突 '+name);
    if (old?.sha===sha) continue;
    if (name.toLowerCase()==='cname') throw Error('禁止修改域名配置');
    changes.push({path:name,sha,type:'blob',mode:old?.mode||'100644'});
  }
  log(repo+' main '+head);
  for (const c of changes) log(remote.has(c.path)?'修改':'新增',c.path);
  for (const name of keep) log('保留远端',name);
  log('变更',changes.length,'保留远端独有文件',keep.length,'删除 0');
  if (!changes.length) return;
  const code=hash(JSON.stringify([repo,head,changes])).slice(0,20);
  if (!apply) {
    log('仅预览。确认后执行 node _pub.mjs --apply '+code+' "提交说明"');
    return code;
  }
  if (args[1]!==code) throw Error('确认码失效，请重新预览');
  const check=async()=>{if(await readHead()!==head) throw Error('远端版本已变化');};
  await check();
  for (const c of changes) {
    const blob=await api('POST','/blobs',{encoding:'base64',content:files.get(c.path).bytes.toString('base64')});
    if (blob.sha!==c.sha) throw Error('上传内容不符 '+c.path);
  }
  const next=valid((await api('POST','/trees',{base_tree:base,tree:changes})).sha);
  const result=await getTree(next);
  const expected=new Map(remote);
  for (const c of changes) expected.set(c.path,c);
  for (const [name,t] of expected) {
    const got=result.get(name);
    if (got?.type!==t.type || got.mode!==t.mode || (t.type!=='tree' && got.sha!==t.sha))
      throw Error('新版本缺失或意外改变 '+name);
  }
  for (const [name,t] of result)
    if (t.type!=='tree' && !expected.has(name)) throw Error('意外新增 '+name);
  const commit=valid((await api('POST','/commits',{message:args[2],tree:next,parents:[head]})).sha);
  await check();
  const updated=await api('PATCH','/refs/heads/main',{sha:commit,force:false});
  if (updated.object.sha!==commit) throw Error('请核实远端版本');
  log('已提交',commit);
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2)).catch(e=>{console.error('停止发布，重试前请重新预览。',e.message);process.exitCode=1;});
}
