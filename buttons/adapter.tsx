import "./cards"
import "./navigation"
import React, {useLayoutEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {createPortal} from 'react-dom'
import {GlassButton} from './src/components/liquid-glass/glass-button'

// Portal into existing links, buttons and disclosure summaries. Their owners retain
// focus, keyboard semantics, routing, icons and disabled/pending behaviour.
function Existing({node,children}:{node:HTMLElement,children?:React.ReactNode}) {
  useLayoutEffect(()=>{
    node.dataset.glassHost=''
    const layer=node.querySelector(':scope > canvas[aria-hidden]')
    if(!layer)return
    node.prepend(layer)
    // Legacy labels may be updated through textContent. Preserve the portal
    // when the label changes, including during responsive layout changes.
    const label=new MutationObserver(()=>{
      if(node.firstChild!==layer)node.prepend(layer)
    })
    label.observe(node,{childList:true})
    return ()=>{
      label.disconnect()
      if(layer.parentNode!==node)node.prepend(layer)
      delete node.dataset.glassHost
      node.style.removeProperty('--sample-ink')
      node.style.removeProperty('--sample-size')
    }
  },[node])
  return createPortal(children,node)
}

const selector=[
 '.chapter-controls button','.horizontal .breadcrumb :is(.chapter-home,summary)',
 '.kit-action','.lpf-search-toggle','.m-search__btn','.m-search__close','.m-setfab',
 '#sbMenuBtn','.back-top-fab','#devWheel button','.sg-actions button','.sg-entry','.sg-back','.sg-apply','.lpf-search-entry button','.ms-clear',
 '.screen-pause','.album-nav','.album-back','.modal__close','.project-nav a',
 '.update-note button','.m-catsheet__close','.ms-close','.settings-gate-btn','.settings-close',
 '.settings-back','.settings-entry','.ms-list button','.sb-toggle','#glassLab button[data-act]','.admin-new','.admin-edit','.adm-drawer-close','.adm-cancel','.adm-save','.bg-arrow','.bg-apply','.sb-collapse','.sb-search-clear'
].join(',')
const root=createRoot(document.createDocumentFragment())
const ids=new WeakMap<HTMLElement,number>()
let serial=0
let sample=null,applied=null
function draw(){
  const nodes=Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(node=>
    !node.closest('[inert],template') && (node.getClientRects().length>0 || node.matches('.kit-action,.sg-actions button,.m-setfab')))
  root.render(nodes.map(node=>{
    if(!ids.has(node)) ids.set(node,++serial)
    const movable=node.id==='devWheelToggle'
    const preset=movable && sample ? sample : applied
    const tinted=node.matches('.admin-new,.adm-save,.sg-apply,.kit-filled,.update-note__ok,.settings-gate-btn')
    const tint=preset ? preset.alpha/100 : .35
    for(const key of ['ink','size']){
      const v=preset?.[key]
      if(v!=null)node.style.setProperty('--sample-'+key,String(v/100))
      else node.style.removeProperty('--sample-'+key)
    }
    const size=node.offsetHeight>56?'xl':node.offsetHeight>42?'lg':node.offsetHeight>35?'md':'sm'
    return <GlassButton asChild key={ids.get(node)} size={size} material={tinted?'tinted':'clear'}
      tint={tint} pull={!movable && preset?.pull!==0}><Existing node={node}/></GlassButton>
  }))
}
let frame=0
function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})
}
window.addEventListener('portfolio:glass',(e:CustomEvent)=>{
  sample=e.detail.sample;applied=e.detail.buttons;schedule()
})
// Ignore canvas paint and external icon changes. Re-scan only on a control or
// ancestor being added, removed or shown. Never poll when the page is idle.
new MutationObserver(records=>{
  for(const r of records) {
    if(r.type==='attributes') {
      const el=r.target as Element
      if(el.matches(selector+',html,body,#settingsPanel,.lpf-searchbox,#devWheel,.m-search,.sg-root') || el.querySelector(selector))return schedule()
    } else for(const n of [...r.addedNodes,...r.removedNodes]) {
      if(n instanceof Element && (n.matches(selector+',[data-glass-host]')||n.querySelector(selector+',[data-glass-host]'))) return schedule()
    }
  }
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','inert','data-open','open']})
for(const name of ['resize','pageshow','chapter:layout'])window.addEventListener(name,schedule)
document.addEventListener('dragstart',e=>{if((e.target as Element).closest('[data-glass-host]')) e.preventDefault()})
schedule()
