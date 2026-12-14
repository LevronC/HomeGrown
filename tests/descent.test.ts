import {describe,it,expect,vi} from 'vitest';
import {cameraAt,STAGES,HANDOVER,groundMpp,FIELD,FIELD_BEARING_DEG,KWEEN,KWEEN_MIN_FRAME_M,travel,greatCircle} from '@/lib/descent/path';
import { resolveCameraShot } from '@/lib/stadium/cameraShots';
import { MATCH_SECTIONS } from '@/lib/sections/registry';
import {groundOffset,aerialHeight,imageGroundBounds} from '@/lib/descent/alignment';
import {releaseMap} from '@/lib/descent/mapLifecycle';
import aerialMeta from '../public/aerial/metadata.json';
describe('Real geography descent',()=>{
 it('visits every stage in order with contiguous caption reading windows',()=>{
  expect(STAGES.map(s=>s.id)).toEqual(['kween','uganda','africa','arc','usa','florida','volusia','deland','spec-martin','handover']);
  STAGES.slice(1).forEach((s,i)=>expect(s.start).toBe(STAGES[i].end));
  STAGES.forEach(s=>expect(s.end-s.start).toBeGreaterThanOrEqual(.055));
 });
 it('has one speed rise and fall per travel segment, without a stationary pause',()=>{
  const d=1e-4;let last=0;
  for(let i=1;i<500;i++){const x=i/1000,v=(travel(x+d)-travel(x-d))/(2*d);expect(v).toBeGreaterThanOrEqual(last);last=v;}
  for(let i=501;i<1000;i++){const x=i/1000,v=(travel(x+d)-travel(x-d))/(2*d);expect(v).toBeLessThanOrEqual(last+1e-8);expect(v).toBeGreaterThan(.1);last=v;}
 });
 it('ends the great circle at the continuity marker',()=>{greatCircle(0).forEach((v,i)=>expect(v).toBeCloseTo(KWEEN[i],8));greatCircle(1).forEach((v,i)=>expect(v).toBeCloseTo(FIELD[i],8));});
 it('keeps Cheminy at two decimal degrees and no closer than 15 km',()=>{
  expect(KWEEN).toEqual([34.58,1.41]);
  for (const [w,h] of [[1440,900],[390,844]] as const) {
    for (let i=0;i<=200;i++) {
      const c=cameraAt(i/200,w,h);
      const near=Math.hypot(c.center[0]-KWEEN[0], c.center[1]-KWEEN[1])<0.4;
      if (!near) continue;
      const across=groundMpp(c.center[1], c.zoom)*Math.min(c.width,c.height);
      expect(across).toBeGreaterThanOrEqual(KWEEN_MIN_FRAME_M-1);
    }
  }
 });
 it('tilts off overhead once the stadium starts to assemble',()=>{
  const over=resolveCameraShot(MATCH_SECTIONS,HANDOVER,{},16/10);
  const rising=resolveCameraShot(MATCH_SECTIONS,0.92,{},16/10);
  expect(over.position.x).toBeCloseTo(0,2);
  expect(Math.hypot(rising.position.x, rising.position.z)).toBeGreaterThan(40);
  expect(rising.position.y).toBeLessThan(over.position.y);
 });
 it.each([[1440,900,.32],[390,844,.40]])('sharp north-up final frame at %i', (w,h,mpp)=>{
  const c=cameraAt(HANDOVER,w,h);expect(c.center[0]).toBeCloseTo(FIELD[0],8);expect(c.center[1]).toBeCloseTo(FIELD[1],8);
  expect(groundMpp(FIELD[1],c.zoom)).toBeCloseTo(mpp,8);expect(.3/mpp).toBeLessThanOrEqual(1.5);
  expect([c.bearing,c.pitch,c.roll]).toEqual([0,0,0]);
 });
});
describe('Photo to stadium alignment',()=>{
 it('maps the real centre mark to scene origin',()=>expect(groundOffset(...FIELD)).toEqual([0,0]));
 it('preserves east and north directions and Web Mercator cosine scale',()=>{
  const [x,z]=groundOffset(FIELD[0]+.001,FIELD[1]);expect(x).toBeCloseTo(97.344,0);expect(z).toBe(0);
  expect(groundOffset(FIELD[0],FIELD[1]+.001)[1]).toBeLessThan(0);
 });
 it.each([[900,.32,42],[844,.4,75]])('matches the perspective ground footprint', (h,mpp,fov)=>{
  const altitude=aerialHeight(h,mpp,fov);expect(2*altitude*Math.tan(fov*Math.PI/360)/h).toBeCloseTo(mpp,12);
 });
 it('uses georeferenced crop bounds, not guessed image dimensions',()=>{const b=imageGroundBounds([FIELD[0]-.001,FIELD[1]-.001,FIELD[0]+.001,FIELD[1]+.001]);expect(b.x).toBeCloseTo(0,6);expect(b.width).toBeCloseTo(194.688,0);expect(b.height).toBeGreaterThan(220);});
 it('places the NAIP crop on the measured centre, within 1.5x at 1x pixel ratio',()=>{
  expect(aerialMeta.nativeMpp).toBeCloseTo(0.3,3);
  expect(aerialMeta.fieldBearingDeg).toBe(FIELD_BEARING_DEG);
  expect(aerialMeta.field[0]).toBeCloseTo(FIELD[0],6);
  expect(aerialMeta.field[1]).toBeCloseTo(FIELD[1],6);
  expect(aerialMeta.screen.desktop.upscale).toBeLessThanOrEqual(1.5);
  expect(aerialMeta.screen.mobile.upscale).toBeLessThanOrEqual(1.5);
  const b=imageGroundBounds(aerialMeta.handoverBounds);
  expect(b.x).toBeCloseTo(0,0);expect(b.z).toBeCloseTo(0,0);
 });
});
describe('Map context ownership',()=>{
 it('removes map resources and explicitly releases a still-active context',()=>{
  const loseContext=vi.fn(),remove=vi.fn();const gl={isContextLost:()=>false,getExtension:()=>({loseContext})};
  const m={getCanvas:()=>({getContext:()=>gl}) as unknown as HTMLCanvasElement,remove};
  expect(releaseMap(m)).toBe(gl);expect(remove).toHaveBeenCalledOnce();expect(loseContext).toHaveBeenCalledOnce();
 });
 it('does not lose an already-released context twice',()=>{
  const getExtension=vi.fn();releaseMap({getCanvas:()=>({getContext:()=>({isContextLost:()=>true,getExtension})}) as unknown as HTMLCanvasElement,remove:vi.fn()});expect(getExtension).not.toHaveBeenCalled();
 });
});
