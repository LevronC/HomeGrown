'use client';
import {useScrollSelector} from '@/lib/scroll/useScrollSelector';
import {STAGES,stageAt} from '@/lib/descent/path';
/** Scripted map renders. Crossfades only, including when WebGL is unavailable. */
export function DescentStill({posterOnly=false}:{posterOnly?:boolean}){
 const stage=useScrollSelector(s=>stageAt(s.globe).id,'kween');
 return <div className="descent-stills" aria-hidden="true">{STAGES.filter(s=>!posterOnly || s.id==='kween').map(s=><picture key={s.id} style={{opacity:posterOnly?(s.id==='kween'?1:0):(stage===s.id?1:0)}}>
  <source media="(max-width:767px)" srcSet={`/stills/descent/${s.id}-390.webp`}/>
  <img src={`/stills/descent/${s.id}-1440.webp`} alt="" loading={s.id==='kween'?'eager':'lazy'} fetchPriority={s.id==='kween'?'high':'low'}/>
 </picture>)}</div>;
}
