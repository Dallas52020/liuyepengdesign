import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {start} from './server.mjs'
import {load} from 'cheerio'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)

test('local access, versioned writes, regenerated pages and restart',async t=>{
  const tmp=fs.mkdtempSync(join(tmpdir(),'portfolio-check-'))
  const root=join(tmp,'site')
  fs.mkdirSync(join(root,'images/projects'),{recursive:true})
  for(const dir of ['js','category','project','images'])fs.cpSync(fileURLToPath(new URL('../'+dir,import.meta.url)),join(root,dir),{recursive:true})
  const boot=()=>start(root,0,join(tmp,'backups'))
  let app=boot(), cookie=''
  t.after(()=>{app.server.close();fs.rmSync(tmp,{recursive:true,force:true})})
  await once(app.server,'listening')
  const call=(path,body,origin=app.url())=>fetch(app.url()+path,{method:body?'POST':'GET',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify(body)})
  const login=async()=>{
    const res=await call('/api/login',{code:app.code})
    assert.equal(res.status,200);cookie=res.headers.get('set-cookie').split(';')[0]
  }
  const list=async()=>await (await call('/api/works')).json()
  assert.equal((await call('/api/work',{})).status,401)
  assert.equal((await call('/api/works')).status,401)
  assert.equal((await call('/_admin/editor.html')).status,404)
  assert.equal((await call('/api/login',{code:'invalid'})).status,401)
  assert.equal((await call('/api/inspect')).status,401)
  await login()
  const inspect=async()=>await (await call('/api/inspect')).json()
  assert.deepEqual((await inspect()).issues,[])
  const {works,version}=await list()
  const fields={mainTitle:'测试作品',subTitle:'A & B',year:'2030',desc:'设计项目',cat:'城市更新与建筑',tagline:'说明',status:'建设中',loc:'北京',tags:['设计']}
  const data={slug:'check-new-test',fields,version}
  const post=body=>call('/api/work/new',body)
  assert.equal((await call('/api/work/new',data,'https://example.org')).status,403)
  for(const invalid of [{mainTitle:''},{year:123},{cat:'missing'},{desc:'<invalid>'}]){
    assert.equal((await post({...data,fields:{...fields,...invalid}})).status,400)
  }
  assert.equal((await post({...data,slug:works[0].slug})).status,409)
  assert.equal((await post(data)).status,200)
  assert.equal((await call('/api/work',data)).status,409)
  const fresh=await list()
  assert.equal(fresh.works.length,works.length+1)
  const page=name=>load(fs.readFileSync(join(root,name+'.html'),'utf8'))
  const card='a[href="../project/check-new-test.html"]'
  assert.equal(page('category/urban')('.cat-cards a').first().attr('href'),'../project/check-new-test.html')
  assert.equal(page('project/check-new-test')('.project-nav .prev').length,0)
  assert.equal(page('project/check-new-test')('.project-nav .next').length,1)
  assert.equal(page('category/urban')(card+' .work-card__title').text(),'测试作品')
  assert.equal(page('project/check-new-test')('.project-title').text(),'测试作品')
  assert.equal(page('category/archive')('#stage-ongoing '+card).length,1)
  const update={...data,version:fresh.version,fields:{...fields,mainTitle:'编辑后',year:'2001',cat:'研究与工作坊',status:'已建成'}}
  assert.equal((await call('/api/work',update)).status,200)
  assert.equal(page('category/archive')('#stage-2001 '+card).length,1)
  assert.equal(page('category/urban')(card).length,0)
  assert.equal(page('category/research')(card).length,1)
  assert.equal(page('category/research')('.cat-cards a').last().attr('href'),'../project/check-new-test.html')
  assert.equal(page('project/check-new-test')('.project-nav .next').length,0)
  assert.equal(page('project/check-new-test')('.project-title').text(),'编辑后')
  assert.equal(fs.readdirSync(join(tmp,'backups')).filter(x=>x!=='local.json').length,2)
  const original=await list()
  // Force an error after two files have been renamed. Check the live files, not the backups.
  const rename=fs.renameSync
  let writes=0
  const stub=t.mock.method(fs,'renameSync',(...args)=>{
    if(++writes===3)throw Error('simulated file failure')
    return rename(...args)
  })
  try{
    const failed=await post({...data,slug:'failed-write-check',version:original.version})
    assert.equal(failed.status,500)
    assert.equal(writes,3)
  }finally{stub.mock.restore()}
  assert.deepEqual(await list(),original)
  assert.equal(fs.existsSync(join(root,'project/failed-write-check.html')),false)
  assert.equal((await call('/api/logout',{})).status,200)
  assert.equal((await call('/api/works')).status,401)
  app.server.close()
  app=boot();await once(app.server,'listening');await login()
  const latest=await list()
  assert.equal(latest.works.at(-1).mainTitle,'编辑后')
  assert.deepEqual(latest.works.slice(0,-1),works)
  const js=fs.readFileSync(join(root,'js/main.js'),'utf8')
  assert.deepEqual(JSON.parse(js.slice(js.indexOf('const works = ')+14,js.indexOf('];')+1)),latest.works)
  assert.ok(require(join(root,'js/data.js')).works.length)
  const change=async(action,slugs,index)=>{
    const r=await call('/api/change',{action,slugs,index,version:(await list()).version})
    assert.equal(r.status,200,await r.text())
    return list()
  }
  const ids=[data.slug,'modular-homestay','robot-brand-identity']
  const hidden=await change('hidden',ids)
  assert.equal(hidden.privateWorks.length,3)
  assert.equal(hidden.works.length,works.length-2)
  assert.equal(page('category/archive')(card).length,0)
  assert.equal(page('project/check-new-test')('.project-title').length,0)
  assert.ok(!hidden.albums[ids[2]])
  assert.ok(!page('category/archive')('.arc-note').text().includes('银河通用'))
  assert.deepEqual((await inspect()).issues,[])
  await change('trash',ids)
  await change('draft',ids)
  const recovered=await change('public',ids)
  assert.equal(recovered.privateWorks.length,0)
  assert.equal(recovered.works.length,works.length+1)
  assert.equal(page('project/check-new-test')('.project-title').text(),'编辑后')
  assert.ok(recovered.albums[ids[2]])
  const prior=recovered.history.findIndex(x=>x.title==='测试作品')
  assert.ok(prior>=0)
  const restored=await change('restore',[data.slug],prior)
  assert.equal(page('project/check-new-test')('.project-title').text(),'测试作品')
  const draft={...data,draft:true,slug:'private-test',version:restored.version}
  assert.equal((await post(draft)).status,200)
  assert.ok(!fs.readFileSync(join(root,'js/data.js'),'utf8').includes('private-test'))
  await change('public',[draft.slug])
  const photo=async(operation,index)=>{
    const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aZkAAAAASUVORK5CYII='
    const r=await call('/api/images',{operation,index,image,version:(await list()).version,slug:ids[2]})
    assert.equal(r.status,200,await r.text())
    return (await list()).albums[ids[2]]
  }
  const album=await photo('upload')
  assert.ok(album.at(-1).src.endsWith('.png'))
  const reordered=await photo('cover',album.length-1)
  assert.equal(reordered[0].src,album.at(-1).src)
  assert.equal(page('project/robot-brand-identity')('.project-hero img').attr('src'),'../'+reordered[0].src)
  assert.deepEqual(await photo('remove',0),recovered.albums[ids[2]])
  const all=(await list()).works.map(w=>w.slug)
  const empty=await change('hidden',all)
  assert.equal(empty.works.length,0)
  assert.deepEqual((await inspect()).issues,[])
  assert.match(page('category/archive')('.arc-note').text(),/暂无公开作品/)
  assert.equal((await post({...data,slug:'fresh-work',version:empty.version})).status,200)
  assert.equal(page('category/archive')('.arc-item').length,1)
  fs.unlinkSync(join(root,'project/fresh-work.html'))
  assert.ok((await inspect()).issues.some(x=>x.includes('fresh-work.html')))
})
