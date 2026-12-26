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
  for(const dir of ['js','category','project'])fs.cpSync(fileURLToPath(new URL('../'+dir,import.meta.url)),join(root,dir),{recursive:true})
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
  await login()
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
  assert.equal(fs.readdirSync(join(tmp,'backups')).length,2)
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
})
