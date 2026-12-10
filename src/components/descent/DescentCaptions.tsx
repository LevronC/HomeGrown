'use client';
import { useEffect,useRef } from 'react';
import { getScrollState,subscribeScroll } from '@/lib/scroll/scrollStore';
import { STAGES,stageAt } from '@/lib/descent/path';
export function DescentCaptions(){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const update=()=>{const stage=stageAt(getScrollState().globe);ref.current?.querySelectorAll<HTMLElement>('[data-caption]').forEach(el=>{const shown=el.dataset.caption===stage.id;el.style.opacity=shown?'1':'0';el.setAttribute('aria-hidden',String(!shown));});};update();return subscribeScroll(update);},[]);
 return <div ref={ref} className="descent-captions">
  <h1 id="pre-match-heading" className="sr-only">From Kween to the home ground.</h1>
  {STAGES.filter(s=>s.id!=='arc').map(s=><p key={s.id} data-caption={s.id} aria-hidden={s.id!=='kween'} style={{opacity:s.id==='kween'?1:0}}>{s.caption}</p>)}
 </div>;
}
