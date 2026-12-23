import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {GlassTabs} from './src/components/liquid-glass/glass-tabs'

type Item={key:string,label:string,title:string,count:string,icon:string,href:string}
type Props={groups:{items:Item[]}[],active:string,hover:(item:Item,node:HTMLElement)=>void,close:()=>void}

declare global {interface Window {mountPortfolioTabs:(element:HTMLElement,props:Props)=>()=>void}}
function Navigation({groups,active,hover,close}:Props){
 const items=groups.flatMap(group=>group.items)
 const [value,setValue]=useState(active||null)
 const timer=useRef<number|undefined>(undefined)
 const current=useRef<string|null>(null)
 function cancel(){
   clearTimeout(timer.current)
   current.current=null
   setValue(active||null)
 }
 useEffect(()=>{
   window.addEventListener('pageshow',cancel)
   return ()=>{window.removeEventListener('pageshow',cancel);clearTimeout(timer.current)}
 },[active])
 function choose(key:string){
   const item=items.find(it=>it.key===key)
   if(!item||!item.href)return
   clearTimeout(timer.current)
   current.current=key
   close()
   setValue(key)
   timer.current=window.setTimeout(()=>{
     const url=new URL(item.href,document.baseURI)
     if(url.href===location.href)cancel()
     else location.assign(url.href)
   },matchMedia('(prefers-reduced-motion:reduce)').matches?0:250)
 }
 function itemOf(target:EventTarget){
   const el=(target as HTMLElement).closest<HTMLElement>('[role=radio]')
   const key=el?.querySelector<HTMLElement>('[data-route]')?.dataset.route
   const item=items.find(it=>it.key===key)
   return el&&item?{el,item}:null
 }
 return <div className="portfolio-routes"
   onPointerOver={e=>{
     const hit=itemOf(e.target)
     if(hit && !e.buttons && e.pointerType==='mouse' && (!(e.relatedTarget instanceof Node)||!hit.el.contains(e.relatedTarget)))hover(hit.item,hit.el)
   }}
   onFocus={e=>{const hit=itemOf(e.target);if(hit&&hit.el.matches(':focus-visible'))hover(hit.item,hit.el)}}
   onKeyDownCapture={e=>{
     if(e.key==='Escape')cancel()
     if(e.key==='Enter'){const hit=itemOf(e.target);if(hit){e.preventDefault();choose(hit.item.key)}}
   }}
   onPointerDownCapture={()=>close()}
   onAuxClick={e=>{const hit=itemOf(e.target);if(hit&&e.button===1)window.open(hit.item.href,'_blank','noopener')}}
   onClickCapture={e=>{
     const hit=itemOf(e.target)
     if(!hit)return
     if(e.metaKey||e.ctrlKey||e.shiftKey){
       e.preventDefault();e.stopPropagation();window.open(hit.item.href,'_blank','noopener');return
     }
     // On a project, its selected chapter is also the route back to the index.
     if(hit.item.key===value&&!current.current)choose(hit.item.key)
   }}>
   <GlassTabs aria-label="网站导航" orientation="vertical" size="lg" value={value}
     onValueChange={choose} className="portfolio-tabs" highlightClassName="portfolio-highlight"
     options={items.map(item=>({
       value:item.key,'aria-label':item.label,
       icon:<span data-route={item.key} className="portfolio-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:item.icon}}/>,
       label:<span className="portfolio-label">{item.label}{item.count&&<small>{item.count}</small>}</span>
     }))}/>
 </div>
}

window.mountPortfolioTabs=(element:HTMLElement,props:Props)=>{
 const root=createRoot(element)
 root.render(<Navigation {...props}/>)
 return ()=>queueMicrotask(()=>root.unmount())
}
window.dispatchEvent(new Event('portfolio:tabs-ready'))
