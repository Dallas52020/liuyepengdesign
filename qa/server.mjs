import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const dir=fileURLToPath(new URL('../portfolio/site-dist/',import.meta.url));
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png',woff2:'font/woff2',ttf:'font/ttf',otf:'font/otf'};
export function preview(port=0){
  if(!fs.existsSync(path.join(dir,'index.html'))) throw Error('请先运行 npm run build');
  const files=new Set(fs.readdirSync(dir,{recursive:true}).filter(f=>fs.lstatSync(path.join(dir,f)).isFile()).map(f=>f.split(path.sep).join('/')));
  const server=http.createServer((req,res)=>{
    try{
      const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';
      if(files.has(name) && ['GET','HEAD'].includes(req.method)){
        const body=fs.readFileSync(path.join(dir,name));
        res.writeHead(200,{'Content-Type':types[name.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store'});
        return res.end(body);
      }
    }catch{}
    res.writeHead(404);res.end();
  });
  return new Promise((resolve,reject)=>server.once('error',reject).listen(port,'127.0.0.1',()=>{
    resolve({server,files,url:'http://127.0.0.1:'+server.address().port+'/'});
  }));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {url}=await preview(Number(process.argv[2]||8080));
  console.log('正式版预览',url,'手机底栏',url+'?nav=bottom');
}
