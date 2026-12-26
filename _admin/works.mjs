import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {load} from 'cheerio'

export function problem(message,status=400){
  throw Object.assign(new Error(message),{status,public:message})
}
function clean(value,max){
  if(typeof value!=='string'||value.length>max||/[<>\0]/.test(value))problem('请检查文本长度，不能包含尖括号或空字符。')
  return value.trim()
}
export function validate({slug,fields:f},s,create){
  if(typeof slug!=='string'||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(slug))problem('标识请用小写英文、数字和短横线。')
  const old=s.works.find(w=>w.slug===slug)
  if(create&&old)problem('项目标识已存在。',409)
  if(!create&&!old)problem('作品不存在。',404)
  if(!f||!Array.isArray(f.tags)||f.tags.length>30)problem('请检查作品资料和标签数量。')
  const w={features:[],recent:false,end:null,...old,slug}
  for(const [key,max] of Object.entries({mainTitle:150,subTitle:250,cat:60,status:20,loc:150,tagline:500,desc:8000}))
    w[key]=clean(f[key],max)
  if(!w.mainTitle)problem('请填写作品标题。')
  if(!Object.hasOwn(s.catMeta,w.cat)&&w.cat!=='品牌与视觉')problem('请选择有效分类。')
  if(!['','已建成','建设中'].includes(w.status))problem('请选择有效状态。')
  if(!/^(20[0-2]\d|203[0-5])$/.test(String(f.year)))problem('年份须为 2000 至 2035 的四位数字。')
  w.tags=f.tags.map(t=>clean(t,80)).filter(Boolean)
  if(!old||w.mainTitle!==old.mainTitle||w.subTitle!==(old.subTitle||''))w.title=w.mainTitle
  w.period=Number(f.year)*10000+((old?.period%10000)||101)
  w.start=Number(f.year)*100+((old?.start%100)||1)
  return w
}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=n=>String(n).slice(0,4)+'.'+String(n).slice(4,6)
const badge=w=>w.status?'<span class="status-badge '+(w.status==='建设中'?'status-building':'status-built')+'">'+esc(w.status)+'</span>':''
const items=arr=>arr.map(v=>'<li>'+esc(v)+'</li>').join('')
function archive($,works,meta,work){
  const prev=new Map()
  $('.arc-item-in').each((_,el)=>prev.set($(el).attr('href'),$.html($(el).closest('li'))))
  const ordered=works.slice().sort((a,b)=>b.period-a.period)
  const groups=new Map()
  for(const w of [...ordered.filter(x=>x.status==='建设中'),...ordered.filter(x=>x.status!=='建设中')]){
    const key=w.status==='建设中'?'ongoing':String(w.start).slice(0,4)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(w)
  }
  const years=[...new Set(ordered.map(w=>String(w.start).slice(0,4)))].reverse()
  $('.cat-desc').text($('.cat-desc').text().replace(/全部\s*\d+/, '全部 '+works.length))
  const values=[works.length,works.length?date(ordered.at(-1).start)+' – '+date(ordered[0].start):'—',groups.get('ongoing')?.length||0,groups.size]
  values.forEach((v,i)=>$('.arc-stat-num').eq(i).text(String(v)))
  $('.arc-stat-sub').eq(0).text('覆盖 '+new Set(works.map(w=>w.cat)).size+' 个板块，含进行中与归档')
  $('.arc-stat-sub').eq(1).text('跨越 '+years.length+' 个年份 · '+years.join('、'))
  $('.arc-stat-sub').eq(2).text('已建成 '+works.filter(x=>x.status==='已建成').length+' 项')
  const label=w=>w.cat==='品牌与视觉'?w.cat:meta(w).label
  const description='全部 '+works.length+' 个项目的统一时间线档案，按时间由新到旧排列并分段梳理。'
  $('meta[name=description]').attr('content',description)
  const notes=$('.arc-note ol').empty()
  const note=text=>notes.append($('<li>').text(text))
  if(ordered.length){
    const describe=w=>date(w.start)+'《'+(w.title||w.mainTitle)+'》 · '+label(w)
    note('最早记录　'+describe(ordered.at(-1)))
    if(ordered.length>1)note('最新记录　'+describe(ordered[0]))
    note('涉及板块　'+[...new Set(ordered.map(label))].join('、'))
    note(['已建成','建设中','未标注'].map(k=>k+' '+works.filter(w=>(w.status||'未标注')===k).length+' 项').join('，'))
  }else{
    note('暂无公开作品。')
    $('.arc-stat-sub').eq(1).text('暂无日期')
    $('.arc-stat-sub').eq(0).text('暂无公开板块')
  }
  $('.arc-index ul').empty()
  let template=$('.arc-stage').first().clone()
  if(!template.length)template=$('<section class="arc-stage"><header class="arc-stage-head"><span class="arc-stage-no"></span><h2 class="arc-stage-title"></h2><span class="arc-stage-en"></span><p class="arc-stage-sum"></p></header><ol class="arc-list"></ol></section>')
  const sections=[]
  for(const [key,list] of groups){
    const id='stage-'+key, name=key==='ongoing'?'进行中':key+' 年'
    $('.arc-index ul').append('<li><a href="#'+id+'">'+name+'<span class="arc-idx-n">'+list.length+'</span></a></li>')
    const orig=$('#'+id)
    const section=(orig.length?orig:template).clone().attr({id,'aria-labelledby':id+'-t'})
    section.find('.arc-stage-no').text(key==='ongoing'?name:key)
    section.find('.arc-stage-title').attr('id',id+'-t').text(name)
    section.find('.arc-stage-en').text(key==='ongoing'?'In Progress':key)
    const categories=[...new Set(list.map(label))]
    section.find('.arc-stage-sum').text(name+'共 '+list.length+' 个项目，涉及'+categories.join('、')+'。')
    const ol=section.find('.arc-list').empty()
    for(const w of list){
      const href='../project/'+w.slug+'.html'
      if(w!==work&&prev.has(href)){ol.append(prev.get(href));continue}
      ol.append('<li class="arc-item"><a class="arc-item-in work-card cat-work" href="'+href+'">'+
        '<div class="arc-item-head"><span class="arc-item-time">'+date(w.start)+(w.status==='建设中'?' – 至今':'')+'</span>'+badge(w)+'</div>'+
        '<h3 class="arc-item-title">'+esc(w.mainTitle||w.title)+'</h3><p class="arc-item-tagline">'+esc(w.tagline)+'</p>'+
        (w.features?.length?'<p class="arc-item-plabel">关键内容与成果</p><ul class="arc-item-points">'+items(w.features)+'</ul>':'')+
        '<div class="arc-item-foot"><span class="arc-item-cat">'+esc(label(w))+'</span><span class="arc-item-loc">'+esc(w.loc)+'</span><ul class="arc-item-tags">'+items(w.tags)+'</ul></div></a></li>')
    }
    sections.push(section)
  }
  $('.arc-stage').remove()
  for(const el of sections)$('main').append(el)
}

export function build(root,s,w,create,files=new Map(),hidden=false,source=null){
  const read=name=>files.get(name)??readFileSync(join(root,name),'utf8')
  const works=s.works.slice()
  const old=works.find(x=>x.slug===w.slug)
  const path='project/'+w.slug+'.html'
  if(create&&!source&&existsSync(join(root,path)))problem('该详情页已存在。',409)
  if(hidden)works.splice(works.indexOf(old),1)
  else if(create)works.push(w)
  else works[works.indexOf(old)]=w
  const data=works.length?JSON.stringify(works,null,4):"[\n]"
  for(const name of ['js/data.js','js/main.js']){
    const src=read(name),re=/((?:const|var) works\s*=\s*)\[[\s\S]*?\n\s*\];/
    if(!re.test(src))problem('数据格式已改变，未写入文件。')
    files.set(name,src.replace(re,(_,start)=>start+data+';'))
  }
  const meta=x=>s.catMeta[x.cat]||s.catMeta['其他作品']
  const m=meta(w), url='../category/'+m.slug+'.html'
  const $=load(source||(create?readFileSync(fileURLToPath(new URL('./template.html',import.meta.url)),'utf8'):read(path)))
  if(!$('.project-title').length)problem('详情模板不完整。')
  $('title').text(w.title+' · 刘业鹏作品集')
  $('meta[name=description]').attr('content',w.title+' — '+m.label+'。'+w.desc)
  $('body').attr('data-cat',m.slug==='archive'?'其他作品':w.cat)
  $('.breadcrumb a').last().attr('href',url).text(m.label)
  $('.breadcrumb .current,.project-title').text(w.title)
  $('.project-cat').text(w.cat==='品牌与视觉'?w.cat:m.label)
  $('.project-meta').html('<span>'+esc(w.loc)+'</span>'+badge(w))
  $('.project-desc').text(w.desc)
  $('.project-nav .back').attr('href',url)
  if(create&&!source){
    $('.project-features,.project-hero,.project-nav .prev,.project-nav .next').remove()
  }
  $('.project-hero img').attr('alt',w.title)
  $('.project-hero-link').attr('aria-label','查看'+w.title+'的图片')
  ;[w.title,w.cat,w.loc||'—',w.status||'状态未注明'].forEach((v,i)=>$('.project-info dd').eq(i).text(v))
  const cover=s.albums?.[w.slug]?.[0]
  if(cover){
    $('.project-hero').remove()
    $('.project-head').after('<figure class="project-hero" data-album="1"><a class="project-hero-link" href="../album.html?slug='+w.slug+'#i=0"><img src="../'+esc(cover.src)+'" alt="'+esc(w.title)+'"></a></figure>')
  }else if(s.albums)$('.project-hero').remove()
  files.set(path,hidden?'<meta charset="utf-8"><meta name="robots" content="noindex"><title>项目未公开</title><a href="../category/archive.html">项目暂未公开，返回档案</a>':$.html())
  // Keep next/previous links in the same chronological order as the admin list.
  const ordered=works.slice().sort((a,b)=>b.period-a.period)
  for(const [i,x] of ordered.entries()){
    const file='project/'+x.slug+'.html'
    const src=files.get(file)||read(file)
    const nav='<nav class="project-nav" aria-label="项目切换">'+
      (i?'<a class="prev" href="../project/'+ordered[i-1].slug+'.html">← 上一项目</a>':'')+
      '<a class="back" href="../category/'+meta(x).slug+'.html">返回目录</a>'+
      (ordered[i+1]?'<a class="next" href="../project/'+ordered[i+1].slug+'.html">下一项目 →</a>':'')+'</nav>'
    const next=src.replace(/<nav class="project-nav"[^>]*>[\s\S]*?<\/nav>/,()=>nav)
    if(src!==next)files.set(file,next)
  }
  const archiveName='category/archive.html',a=load(read(archiveName))
  archive(a,works,meta,w)
  files.set(archiveName,a.html())
  let thumb=''
  for(const slug of new Set([old&&meta(old).slug,m.slug])){
    if(!slug||slug==='archive')continue
    const name='category/'+slug+'.html',c=load(read(name))
    const card=c('.cat-cards a[href="../'+path+'"]')
    if(cover)thumb='<img src="../'+esc(cover.thumb||cover.src)+'" loading="lazy">'
    else if(!s.albums&&card.length)thumb=card.find('.work-card__thumb').html()
    if(hidden||slug!==m.slug)card.remove()
    else{
      if(!c('.cat-cards').length)problem('分类模板不完整。')
      const el=card.length?card:c('<a class="work-card cat-work"></a>').attr('href','../'+path).appendTo('.cat-cards')
      el.html('<span class="work-card__thumb">'+(thumb||'<span class="type-cover"><b>'+String(works.indexOf(w)+1).padStart(2,'0')+'</b><span>'+m.label+'</span></span>')+'</span>'+
        '<span class="work-card__body"><span class="work-card__cat">'+m.label+'</span><span class="work-card__title">'+esc(w.mainTitle)+'</span>'+
        (w.subTitle?'<span class="work-card__subtitle">'+esc(w.subTitle)+'</span>':'')+
        '<span class="cat-tags">'+w.tags.map(t=>'<span class="wc-tag">'+esc(t)+'</span>').join('')+'</span></span>')
      el.find('img').attr('alt',w.title)
      el.find('.type-cover span').text(m.label)
    }
    const periods=new Map(works.map(x=>['../project/'+x.slug+'.html',x.period]))
    const cards=c('.cat-cards a.cat-work').toArray()
    cards.sort((a,b)=>(periods.get(c(b).attr('href'))||0)-(periods.get(c(a).attr('href'))||0))
    for(const card of cards)c('.cat-cards').append(card)
    files.set(name,c.html())
  }
  return files
}
