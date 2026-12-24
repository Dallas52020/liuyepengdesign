import React from 'react'
import {createRoot} from 'react-dom/client'
import {createPortal} from 'react-dom'
import {GlassCard} from './src/components/liquid-glass/glass-card'

// The existing element keeps its link, focus target, layout and content. Only
// its decorative surface belongs to React. Ignore the wall's measuring copies.
const cardOptics = {saturation: 1} // Match the CSS fallback without boosting the backdrop.
const selector = '.work-card,.cat-card>a,.arc-stat,.arc-item-in,.contact-email-card,.project-info'
const root = createRoot(document.createDocumentFragment())
const keys = new WeakMap<Element, number>()
let nextKey = 0
let frame = 0
let previous = ''
function refresh() {
  frame = 0
  const html = document.documentElement
  const number = (name:string) => {
    const value = parseFloat(html.style.getPropertyValue(name))
    return Number.isFinite(value) ? value : undefined
  }
  const tint = number('--card-alpha')
  const blur = number('--card-blur')
  const cards = Array.from(document.querySelectorAll(selector)).filter(card =>
    !card.closest('.wall-probe,template') && !card.parentElement?.closest(selector))
  const ids = cards.map(card => {
    // The glass sits behind the native markup. Never sample its own text or cover.
    card.setAttribute("data-glass-skip", "")
    if (!keys.has(card)) keys.set(card, ++nextKey)
    return keys.get(card)!
  })
  const signature = [tint,blur,...ids].join('/')
  if (signature === previous) return
  previous = signature
  root.render(cards.map((card,i) => createPortal(
    <GlassCard aria-hidden="true" className="portfolio-card rounded-[inherit]"
      tint={tint} blur={blur} optics={cardOptics} />, card, String(ids[i])
  )))
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(refresh)
}
new MutationObserver(records => {
  for (const record of records) {
    for (const node of [...record.addedNodes,...record.removedNodes]) {
      if (node instanceof Element && (node.matches(selector) || node.querySelector(selector))) {
        schedule()
        return
      }
    }
  }
}).observe(document.body,{childList:true,subtree:true})
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['style']})
refresh()

// Move the layout shell only. The lens, deck transforms and link targets stay native.
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (any-hover: hover)')
let active: HTMLElement | null = null
let moveFrame = 0
let x = 0, y = 0
function clearHover() {
  cancelAnimationFrame(moveFrame)
  moveFrame = 0
  if (!active) return
  active.removeAttribute('data-card-hover')
  for (const key of ['--card-x','--card-y','--card-turn']) active.style.removeProperty(key)
  active = null
}
function paintHover() {
  moveFrame = 0
  if (!active) return
  const box = active.getBoundingClientRect()
  const u = Math.min(1, Math.max(0, (x - box.left) / box.width))
  const v = Math.min(1, Math.max(0, (y - box.top) / box.height))
  const limit = Math.min(2.4, 900 / Math.max(box.width,box.height))
  active.style.setProperty('--card-x', u*100+'%')
  active.style.setProperty('--card-y', v*100+'%')
  active.style.setProperty('--card-turn', 'perspective(1000px) rotateX('+((2*v-1)*limit)+'deg) rotateY('+((1-2*u)*limit)+'deg)')
  active.setAttribute('data-card-hover','')
}
function follow(event:PointerEvent) {
  if (!motion.matches || event.pointerType !== 'mouse' || event.buttons) return clearHover()
  const card = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null
  if (card !== active) {
    clearHover()
    if (!card?.querySelector(':scope > .portfolio-card')) return
    active = card
  }
  if (!active) return
  x = event.clientX
  y = event.clientY
  if (!moveFrame) moveFrame = requestAnimationFrame(paintHover)
}
document.addEventListener('pointerover',follow)
document.addEventListener('pointermove',follow)
document.addEventListener('pointerout',event=>{
  if (active && (!(event.relatedTarget instanceof Node) || !active.contains(event.relatedTarget))) clearHover()
})
document.addEventListener('pointercancel',clearHover)
document.addEventListener('scroll',clearHover,true)
window.addEventListener('blur',clearHover)
window.addEventListener('resize',clearHover)
motion.addEventListener('change',clearHover)
