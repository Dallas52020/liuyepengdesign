import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const output = path.resolve(here, '../portfolio/js');
const check = process.argv[2] === '--check';
if (process.argv.length > (check ? 3 : 2)) throw Error('只支持 --check 参数');
const targets = [
  ['float-nav-glass','vite.config.js','nav-glass.js'],
  ['float-nav-glass','vite.tabbar.config.js','tabbar.js'],
  ['glisse-demo','vite.settingslib.config.js','settings-glass.js','bg-bloom.jpg']
];
const files = new Map();
for (const [project, config, ...names] of targets) {
  const cwd = path.join(here,project);
  const vite = path.join(cwd,'node_modules/vite/bin/vite.js');
  if (!fs.existsSync(vite)) throw Error('请先在开发包根目录执行 npm run setup');
  const stage = fs.mkdtempSync(path.join(cwd,'.compile-'));
  try {
    execFileSync(process.execPath,[vite,'build','--config',config,'--outDir',stage],{cwd,stdio:'inherit'});
    for (const name of names) {
      const data = fs.readFileSync(path.join(stage,name));
      if (!data.length) throw Error('空产物 '+name);
      files.set(name,data);
    }
  } finally {
    fs.rmSync(stage,{recursive:true,force:true});
  }
}
// 三项编译均成功后才允许更新主站，仅写入明确列出的文件。
for (const [name,data] of files) {
  const dest = path.join(output,name);
  if (fs.existsSync(dest) && fs.readFileSync(dest).equals(data)) {
    console.log('一致',name);
  } else if (check) {
    console.error('差异',name);
    process.exitCode=1;
  } else {
    fs.writeFileSync(dest,data);
    console.log('已更新',name);
  }
}
