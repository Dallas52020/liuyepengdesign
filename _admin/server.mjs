import express from 'express'
import {randomBytes, createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join,resolve,dirname} from 'node:path'
import {homedir} from 'node:os'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {build,validate,problem} from './works.mjs'

const here=fileURLToPath(new URL('.',import.meta.url))
const require=createRequire(import.meta.url)
const random=()=>randomBytes(24).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
export function start(root,port=8080,backups=join(homedir(),'.portfolio-backups',hash(root).slice(0,12))){
  const app=express(), code=random().slice(0,14)
  let session='', expires=0, attempts=0, resetAt=0
  const url=()=> 'http://127.0.0.1:'+server.address().port
  function state(){
    const path=join(root,'js/data.js')
    delete require.cache[require.resolve(path)]
    const {works,catMeta}=require(path)
    const version=hash(fs.readFileSync(path,'utf8')+'\n'+fs.readFileSync(join(root,'js/main.js'),'utf8'))
    return {works,catMeta,version}
  }
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    res.set({'Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
    if('http://'+req.get('host')!==url())return res.sendStatus(403)
    if(!['GET','HEAD'].includes(req.method) && (req.get('origin')!==url() || !req.is('application/json')))
      return res.status(403).json({error:'请从本机后台重新打开。'})
    req.allowed=Date.now()<expires && !!session && (req.get('cookie')||'').split(/;\s*/).includes('portfolio='+session)
    next()
  })
  app.use(express.json({limit:'32kb'}))
  app.get('/admin.html',(req,res)=>res.sendFile(join(here,req.allowed?'editor.html':'login.html'),{cacheControl:false}))
  app.post('/api/login',(req,res)=>{
    if(Date.now()>resetAt){attempts=0;resetAt=Date.now()+60000}
    if(++attempts>10)return res.status(429).json({error:'请稍后再试。'})
    if(req.body.code!==code)return res.status(401).json({error:'请核对本次启动窗口中的管理码。'})
    session=random();expires=Date.now()+8*3600000;attempts=0
    res.cookie('portfolio',session,{httpOnly:true,sameSite:'strict',path:'/'}).json({ok:true})
  })
  app.use('/api',(req,res,next)=>req.allowed?next():res.status(401).json({error:'登录已失效。请刷新页面重新登录。'}))
  app.post('/api/logout',(req,res)=>{session='';res.clearCookie('portfolio').json({ok:true})})
  app.get('/api/works',(req,res)=>{
    const {version,works}=state()
    res.json({version,works})
  })
  app.post(['/api/work','/api/work/new'],(req,res)=>{
    const s=state()
    if(req.body.version!==s.version)problem('其他窗口已修改数据，请刷新后再编辑。',409)
    const create=req.path.endsWith('/new')
    const work=validate(req.body,s,create)
    const files=build(root,s,work,create)
    commit(root,backups,files)
    res.json({ok:true,slug:work.slug,version:state().version})
  })
  app.use('/api',(req,res)=>res.status(404).json({error:'接口不存在。'}))
  app.get('/',(req,res)=>res.redirect('/index.html'))
  app.use((req,res,next)=>{
    // Only public website assets. Never serve the editor template or backups.
    if(!/^(?:\/[a-z-]+\.html|\/whisland\.png|\/(?:project|category|js|css|images|fonts|buttons|styles|studio)\/(?!.*\.\.)[\w./-]+)$/i.test(req.path))return res.sendStatus(404)
    next()
  })
  app.use(express.static(root,{cacheControl:false,redirect:false,index:false}))
  app.use((e,req,res,next)=>{
    if(!e.public)console.error(e.message)
    res.status(e.status||500).json({error:e.public||'操作失败，请检查终端和文件权限，再刷新核对。'})
  })
  const server=app.listen(port,'127.0.0.1')
  return {server,code,url}
}

// Synchronous updates serialize writes in this process. Stage all files first.
function commit(root,backups,files){
  const dir=join(backups,new Date().toISOString().replace(/[:.]/g,'-')+'-'+random().slice(0,6))
  const moved=[], staged=[]
  try{
    for(const [name,content] of files){
      const dst=join(root,name), bak=join(dir,name), tmp=dst+'.'+random()+'.tmp'
      const exists=fs.existsSync(dst)
      fs.mkdirSync(dirname(bak),{recursive:true})
      if(exists)fs.copyFileSync(dst,bak)
      staged.push({dst,bak,exists,tmp})
      fs.writeFileSync(tmp,content,{flag:'wx'})
    }
    fs.writeFileSync(join(dir,'manifest.json'),JSON.stringify(staged.map(({dst,exists})=>({dst,exists}))))
    for(const item of staged){fs.renameSync(item.tmp,item.dst);moved.push(item)}
  }catch(e){
    for(const item of moved.reverse()){
      if(item.exists)fs.copyFileSync(item.bak,item.dst)
      else fs.unlinkSync(item.dst)
    }
    throw e
  }finally{for(const item of staged)fs.rmSync(item.tmp,{force:true})}
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {server,url,code}=start(resolve(here,'..'))
  server.on('listening',()=>console.log('本机后台  '+url()+'/admin.html\n本次管理码  '+code+'\n保存仅修改本机文件。关闭此窗口即可停止服务。'))
  server.on('error',e=>{console.error('启动失败',e.message);process.exitCode=1})
}
