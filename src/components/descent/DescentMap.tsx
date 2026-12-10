'use client';
import {useEffect,useRef} from 'react';
import type {Map as LibreMap,GeoJSONSource} from 'maplibre-gl';
import {getScrollState,subscribeScroll} from '@/lib/scroll/scrollStore';
import {cameraAt,FIELD,KWEEN,HANDOVER,STAGES,clamp,stageAt} from '@/lib/descent/path';
import {createArc} from '@/lib/descent/arc';
import {releaseMap} from '@/lib/descent/mapLifecycle';
import {TileQueue} from '@/lib/descent/tiles';
import manifest from '../../../public/tiles/path-manifest.json';

export function DescentMap({onUnavailable}:{onUnavailable:()=>void}){
 const host=useRef<HTMLDivElement>(null);
 const fail=useRef(onUnavailable);useEffect(()=>{fail.current=onUnavailable;});
 useEffect(()=>{
  let cancelled=false,map:LibreMap|undefined,unsubscribe:(()=>void)|undefined;
  let raf=0,queue:TileQueue|undefined;
  const start=async()=>{
   const ml=await import('maplibre-gl');if(cancelled||!host.current)return;
   queue=new TileQueue();
   const width=innerWidth,height=innerHeight,bp=width<768?'390':'1440';
   const tiles=manifest[bp] as Record<string,number>;
   const allowed=new Set(Object.keys(tiles));
   // Missing edge tiles at other aspect ratios resolve to a georeferenced parent, never a blank tile.
   ml.addProtocol('usgs',async({url})=>{
    let key=url.replace('usgs://','');const original=key.split('/').map(Number);
    let [z,y,x]=original;
    while(!allowed.has(key)&&z>0){z--;y=Math.floor(y/2);x=Math.floor(x/2);key=`${z}/${y}/${x}`;}
    const bytes=await queue!.request(`/tiles/usgs/${key}.jpg`,-1);
    if(z===original[0])return {data:bytes};
    const image=await createImageBitmap(new Blob([bytes]));const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const scale=2**(original[0]-z),size=256/scale;
    canvas.getContext('2d')!.drawImage(image,(original[2]%scale)*size,(original[1]%scale)*size,size,size,0,0,256,256);image.close();
    const blob=await new Promise<Blob>(r=>canvas.toBlob(b=>r(b!),'image/jpeg',.85));return {data:await blob.arrayBuffer()};
   });
   try{
    map=new ml.Map({container:host.current,interactive:false,attributionControl:false,pixelRatio:1,fadeDuration:0,maxTileCacheSize:1000,
     canvasContextAttributes:{antialias:true,preserveDrawingBuffer:true},...cameraAt(getScrollState().globe,width,height),
     style:{version:8,projection:{type:'globe'},sources:{
      base:{type:'raster',tiles:['usgs://{z}/{y}/{x}'],tileSize:256,maxzoom:0},
      imagery:{type:'raster',tiles:['usgs://{z}/{y}/{x}'],bounds:[-125,-30,65,55],tileSize:256,maxzoom:16},
     },layers:[{id:'space',type:'background',paint:{'background-color':'#071b24'}},{id:'base',type:'raster',source:'base',paint:{'raster-fade-duration':0}},{id:'imagery',type:'raster',source:'imagery',paint:{'raster-fade-duration':0}}]}});
   }catch(error){console.error("Map initialization",error);fail.current();return;}
   const m=map;
   (window as unknown as {__descentMap?:LibreMap}).__descentMap=m;
   m.on('error',e=>console.error('Map imagery:',e.error.message));
   m.once('load',async()=>{
    if(cancelled)return;
    m.addLayer(createArc(()=>getScrollState().globe));
    for(const name of ['florida','volusia','deland']){
     m.addSource(name,{type:'geojson',data:`/geo/${name}.json`,lineMetrics:true});
     for(const halo of [true,false])m.addLayer({id:`${name}-${halo?'halo':'line'}`,source:name,type:'line',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':halo?'#ffffff':'#095540','line-width':halo?2.5:1.5,'line-opacity':0}});
    }
    m.addSource('marker',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'Point',coordinates:KWEEN}}});
    m.addLayer({id:'marker',type:'circle',source:'marker',paint:{'circle-radius':4,'circle-color':'#ffffff','circle-stroke-color':'#095540','circle-stroke-width':1.5}});
    // Same native ortho crop is used by the final map and the R3F ground.
    const meta=await fetch('/aerial/metadata.json').then(r=>r.ok?r.json():null).catch(()=>null);
    if(cancelled)return;
    if(meta){
     m.addSource('ortho',{type:'raster',tiles:[`${location.origin}/aerial/tiles/{z}/{y}/{x}.jpg`],tileSize:256,minzoom:17,maxzoom:19,bounds:meta.bounds});
     m.addLayer({id:'ortho',type:'raster',source:'ortho',minzoom:15.8,paint:{'raster-fade-duration':0}} ,'marker');
    }
    let lastStage='';
    const update=()=>{
     if(cancelled)return;const t=getScrollState().globe;
     m.jumpTo(cameraAt(t,innerWidth,innerHeight));
     const stage=stageAt(t);
     host.current?.setAttribute('data-stage',stage.id);
     for(const s of STAGES.filter(s=>['florida','volusia','deland'].includes(s.id))){
      const p=clamp((t-s.start)/.045),opacity=t<s.start?0:1-clamp((t-(s.end-.025))/.025);
      for(const suffix of ['halo','line']){
       m.setPaintProperty(`${s.id}-${suffix}`,'line-opacity',opacity);
       m.setPaintProperty(`${s.id}-${suffix}`,'line-gradient',['step',['line-progress'],suffix==='halo'?'#ffffff':'#095540',Math.max(.00001,p),'rgba(0,0,0,0)']);
      }
     }
     if(stage.id!==lastStage){lastStage=stage.id;(m.getSource('marker') as GeoJSONSource)?.setData({type:'Feature',properties:{},geometry:{type:'Point',coordinates:t<.30?KWEEN:FIELD}});}
     // Prioritize only the next slice, never preload the full descent on entry.
     const ahead=t===0?.025:Math.min(HANDOVER,t+.08);
     for(const [key,first] of Object.entries(tiles))if(first<=ahead)queue!.request(`/tiles/usgs/${key}.jpg`,first<t?1:2+first).catch(()=>{});
    };
    const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(update);};
    unsubscribe=subscribeScroll(schedule);update();
   });
  };start().catch(error=>{console.error("Map startup",error);fail.current();});
  return ()=>{cancelled=true;cancelAnimationFrame(raf);unsubscribe?.();queue?.stop();if(map){const gl=releaseMap(map);(window as unknown as {__releasedMapContext?:WebGLRenderingContext|null}).__releasedMapContext=gl;}(window as unknown as {__descentMap?:LibreMap}).__descentMap=undefined;};
 },[]);
 return <div ref={host} className="descent-map" aria-hidden="true" data-map="descent"/>;
}
