import {inspectSite} from './inspect.mjs'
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
  const privatePath=join(backups,'local.json')
  function state(){
    const path=join(root,'js/data.js')
    delete require.cache[require.resolve(path)]
    const {works,catMeta}=require(path)
    const local=fs.existsSync(privatePath)?JSON.parse(fs.readFileSync(privatePath,'utf8')):{items:{},events:[]}
    const albumFile=join(root,'js/albums.js')
    delete require.cache[require.resolve(albumFile)]
    const {albums}=require(albumFile)
    if(works.some(w=>Object.hasOwn(local.items,w.slug)))problem('公开作品和本机私有记录存在同名标识，请检查工作副本与备份。',409)
    const version=hash(JSON.stringify(albums)+JSON.stringify(local)+fs.readFileSync(path,'utf8')+'\n'+fs.readFileSync(join(root,'js/main.js'),'utf8'))
    return {works,catMeta,version,local,albums}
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
  app.post('/api/images',(req,res,next)=>req.allowed?next():res.sendStatus(401),express.json({limit:'8mb'}),(req,res)=>{
    const s=state(),{version,slug,operation,index,image}=req.body
    if(version!==s.version)problem('数据已更新，请刷新后再试。',409)
    const work=s.works.find(x=>x.slug===slug)
    if(!work)problem('只支持公开列表中的作品。')
    const files=new Map(), list=s.albums[slug]||[]
    if(operation==='upload'){
      if(typeof image!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(image))problem('请使用 JPG、PNG 或 WebP。')
      const bytes=Buffer.from(image.split(',')[1],'base64')
      const ext=bytes.subarray(0,3).toString('hex')==='ffd8ff'?'jpg':
        bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':
        bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':''
      if(!ext||bytes.length>5*1024*1024)problem('图片格式错误或超过 5 MB。')
      const src='images/projects/'+slug+'-'+hash(bytes).slice(0,20)+'.'+ext
      if(list.some(x=>x.src===src))problem('图片已经存在。')
      files.set(src,bytes)
      list.push({src,thumb:src,caption:work.mainTitle,credit:'刘业鹏'})
    }else{
      if(!Number.isInteger(index)||!list[index])problem('请选择图片。')
      const [item]=list.splice(index,1)
      if(operation==='cover')list.unshift(item)
      else if(operation==='up')list.splice(Math.max(0,index-1),0,item)
      else if(operation!=='remove')problem('图片操作无效。')
    }
    if(list.length)s.albums[slug]=list
    else delete s.albums[slug]
    const src=fs.readFileSync(join(root,'js/albums.js'),'utf8')
    const end=src.indexOf('if (typeof module')
    if(end<0)problem('图集格式已变化。')
    files.set('js/albums.js','const ALBUMS = '+JSON.stringify(s.albums,null,2)+';\n'+src.slice(end))
    build(root,s,work,false,files)
    s.local.events.unshift({at:new Date().toISOString(),action:'图片 · '+({cover:'设置封面',up:'前移',upload:'上传',remove:'移除'})[operation],work})
    files.set('local.json',JSON.stringify(s.local))
    commit(root,backups,files)
    res.json({ok:true})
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
  app.get('/api/inspect',(req,res)=>{
    const s=state()
    res.json({...inspectSite(root,s),version:s.version})
  })
  app.get('/api/works',(req,res)=>{
    const {version,works,local,albums}=state()
    res.json({version,works,albums,privateWorks:Object.values(local.items).map(x=>({...x.work,visibility:x.visibility})),
      history:local.events.map(({at,action,work})=>({at,action,slug:work.slug,title:work.mainTitle}))})
  })
  app.post(['/api/work','/api/work/new','/api/change'],(req,res)=>{
    const s=state(), {local}=s, files=new Map()
    if(req.body.version!==s.version)problem('数据已变化，请刷新后再编辑。',409)
    const {slug,slugs,action}=req.body
    function record(work,action){
      local.events.unshift({at:new Date().toISOString(),work,action})
    }
    if(req.path==='/api/change'){
      const labels={trash:'移入回收站',draft:'存为草稿',hidden:'隐藏',public:'加入公开列表',restore:'恢复资料'}
      if(!Object.hasOwn(labels,action)||!Array.isArray(slugs)||!slugs.length||slugs.length>100||new Set(slugs).size!==slugs.length)problem('请选择 1 至 100 个不同作品。')
      for(const id of slugs){
        if(typeof id!=='string'||!(/^[a-z0-9][a-z0-9-]*$/).test(id)||Object.hasOwn(Object.prototype,id))problem('标识错误。')
        const saved=local.items[id],old=saved?.work||s.works.find(x=>x.slug===id)
        if(!old)problem('作品不存在。')
        const path='project/'+id+'.html'
        if(action==='restore'){
          const past=local.events[req.body.index]?.work
          if(!Number.isInteger(req.body.index)||past?.slug!==id||slugs.length!==1)problem('历史版本不存在。')
          if(saved)saved.work=past
          else build(root,s,past,false,files)
          record(old,'恢复前的资料')
          record(past,labels[action])
        }else if(action==='public'){
          if(!saved||saved.visibility==='trash')problem('请先从回收站恢复到草稿。')
          if(saved.album)s.albums[id]=saved.album
          build(root,s,old,true,files,false,saved.source)
          s.works.push(old)
          delete local.items[id]
          record(old,labels[action])
        }else{
          if(!saved){
            const album=s.albums[id]
            delete s.albums[id]
            const source=fs.readFileSync(join(root,path),'utf8')
            build(root,s,old,false,files,true)
            s.works=s.works.filter(x=>x.slug!==id)
            local.items[id]={work:old,source,album,visibility:action}
          }else saved.visibility=action
          record(old,labels[action])
        }
      }
    }else{
      const create=req.path==='/api/work/new'
      const saved=Object.hasOwn(local.items,slug)?local.items[slug]:null
      const old=saved?.work||s.works.find(x=>x.slug===slug)
      const work=validate(req.body,{...s,works:saved?[...s.works,saved.work]:s.works},create)
      if(Object.hasOwn(Object.prototype,work.slug))problem('请更换标识。')
      if(old)record(old,'修改前的资料')
      if(saved)saved.work=work
      else if(create&&req.body.draft){
        if(fs.existsSync(join(root,'project',slug+'.html')))problem('页面已存在。')
        local.items[slug]={work,source:null,visibility:'draft'}
      }else build(root,s,work,create,files)
      record(work,create?'新建':'修改')
    }
    if(req.path==='/api/change'){
      const src=fs.readFileSync(join(root,'js/albums.js'),'utf8')
      const end=src.indexOf('if (typeof module')
      if(end<0)problem('图集格式已变化。')
      files.set('js/albums.js','const ALBUMS = '+JSON.stringify(s.albums,null,2)+';\n'+src.slice(end))
    }
    files.set('local.json',JSON.stringify(local))
    commit(root,backups,files)
    res.json({ok:true,slug,version:state().version})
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
      const dst=join(name==='local.json'?backups:root,name), bak=join(dir,name), tmp=dst+'.'+random()+'.tmp'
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
