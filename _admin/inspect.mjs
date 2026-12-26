import {readFileSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {load} from 'cheerio'
import {isDeepStrictEqual} from 'node:util'

// Compare the generated home array without executing browser code.
function homeWorks(src){
  const literal=src.match(/const works\s*=\s*(\[[\s\S]*?\n\s*\]);/)?.[1]
  if(!literal)throw Error()
  return JSON.parse(literal.replace(/"(?:\\.|[^"\\])*"|([a-zA-Z]+)\s*:|,(?=\s*[}\]])/g,
    (token,key)=>key?'"'+key+'":':token===','?'':token))
}
export function inspectSite(root,{works,albums,catMeta,local}){
  const issues=[]
  let images=0
  const read=name=>readFileSync(join(root,name),'utf8')
  const page=name=>{
    try{return load(read(name))}
    catch{issues.push('页面缺失 · '+name);return load('')}
  }
  try{
    if(!isDeepStrictEqual(homeWorks(read('js/main.js')),works))issues.push('首页作品与后台公开清单不一致')
  }catch{issues.push('无法核对 js/main.js 中的首页作品清单')}
  const ids=new Set(works.map(w=>w.slug))
  if(ids.size!==works.length)issues.push('公开作品存在重复标识')
  for(const [cat,m] of Object.entries(catMeta)){
    const archive=m.slug==='archive'
    const $=page('category/'+m.slug+'.html')
    const expected=new Set(works.filter(w=>archive||w.cat===cat).map(w=>'../project/'+w.slug+'.html'))
    const links=$(archive?'.arc-item-in':'.cat-cards a.cat-work')
    links.each((_,e)=>{
      const href=$(e).attr('href')
      if(!expected.delete(href))issues.push(m.label+' · 多余或重复链接 '+href)
    })
    for(const href of expected)issues.push(m.label+' · 缺少 '+href)
    if(archive&&$('.arc-stat-num').first().text().trim()!==String(works.length))issues.push('档案总数与公开清单不一致')
  }
  for(const w of works){
    if(!/^[a-z0-9-]+$/.test(w.slug)){issues.push('异常标识 '+w.slug);continue}
    const $=page('project/'+w.slug+'.html')
    if($('.project-title').text().trim()!==w.title)issues.push(w.slug+' · 详情标题不一致')
    $('.project-nav a[href*="project/"]').each((_,a)=>{
      const href=$(a).attr('href')
      if(!ids.has(href.split('/').pop().replace(/\.html$/,'')))issues.push(w.slug+' · 跳转目标未公开 '+href)
    })
    for(const image of albums[w.slug]||[]){
      images++
      for(const path of new Set([image.src,image.thumb||image.src])){
        try{
          if(!/^images\//.test(path)||path.includes('..')||path.includes('\\'))throw Error()
          const file=statSync(join(root,path))
          if(!file.isFile()||!file.size)throw Error()
        }catch{issues.push(w.slug+' · 图片缺失或路径异常 '+path)}
      }
    }
  }
  for(const slug of Object.keys(local.items)){
    if(albums[slug])issues.push(slug+' · 非公开作品仍在图集索引中')
  }
  return {count:works.length,images,issues}
}
