// 使用脚本所在目录，Studio 仅同步审核过的入口，不复制原始工程。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dest = path.join(root, 'site-dist');
const work = path.join(root, '.sync-work');
const stage = path.join(work, 'next');
const backup = path.join(work, 'previous');
const pages = ['index.html','about.html','contact.html','admin.html','album.html','studio/index.html'];
const assets = ['css','js','category','project','images','fonts','styles'];
const stat = p => fs.lstatSync(p, {throwIfNoEntry:false});

function copy(src, out) {
  const info = fs.lstatSync(src);
  if (info.isDirectory()) {
    fs.mkdirSync(out, {recursive:true});
    for (const name of fs.readdirSync(src)) copy(path.join(src,name),path.join(out,name));
  } else if (info.isFile()) {
    fs.copyFileSync(src,out);
  } else throw Error('不支持链接或特殊文件 '+src);
}

function sync() {
  const existing = stat(dest);
  if (existing && !existing.isDirectory()) throw Error('site-dist 不是普通目录');
  const config = path.join(root,'CNAME');
  if (!stat(config)?.isFile() || fs.readFileSync(config,'utf8').trim() !== 'liuyepengdesign.cn')
    throw Error('请检查源码根目录的 CNAME');
  const cname = path.join(dest,'CNAME');
  if (stat(cname) && (!stat(cname).isFile() || fs.readFileSync(cname,'utf8').trim() !== 'liuyepengdesign.cn'))
    throw Error('CNAME 域名冲突，保留原配置');
  for (const name of [...pages,'styles/ascii-cloud.html']) {
    const info = stat(path.join(root,name));
    if (!info?.isFile() || !info.size) throw Error('缺少必要文件或文件为空 '+name);
  }
  for (const name of assets) {
    if (!stat(path.join(root,name))?.isDirectory()) throw Error('缺少资源目录 '+name);
  }
  // 互斥工作目录。异常退出后保留现场，避免误清理上一次同步的备份。
  try { fs.mkdirSync(work); }
  catch (e) {
    if (e.code==='EEXIST') throw Error('已有同步任务或未完成的同步，请检查 .sync-work');
    throw e;
  }
  let preserveBackup = false;
  try {
    if (existing) copy(dest,stage);
    else fs.mkdirSync(stage);
    if (!stat(cname)) fs.writeFileSync(path.join(stage,'CNAME'),'liuyepengdesign.cn');
    fs.mkdirSync(path.join(stage,'studio'),{recursive:true});
    for (const name of [...pages,...assets]) copy(path.join(root,name),path.join(stage,name));
    const count = fs.readdirSync(stage,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).length;
    if (existing) fs.renameSync(dest,backup);
    try { fs.renameSync(stage,dest); }
    catch (e) {
      if (existing) {
        preserveBackup = true;
        fs.renameSync(backup,dest);
        preserveBackup = false;
      }
      throw e;
    }
    console.log('copied',count,'files',existing?'同步完成':'初始化完成');
  } finally {
    if (preserveBackup) console.error('请从 .sync-work/previous 恢复 site-dist');
    else fs.rmSync(work,{recursive:true,force:true});
  }
}
try { sync(); }
catch (e) { console.error('同步停止，请勿发布。',e.message); process.exitCode=1; }
