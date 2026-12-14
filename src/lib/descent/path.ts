/** Shared by the renderer, tile-cover recorder and numerical tests. No browser dependencies. */
export const EARTH_CIRCUMFERENCE = 40075016.68557849;
/**
 * Cheminy, rounded to 2 decimal degrees on purpose.
 * Do not store or ship a more precise coordinate for this point.
 * The opening stays at district scale: the frame is never closer than KWEEN_MIN_FRAME_M.
 */
export const KWEEN: [number, number] = [34.58, 1.41];
/** Shortest ground distance across the opening frame. Do not zoom closer than this over KWEEN. */
export const KWEEN_MIN_FRAME_M = 15000;
/** Opening frame, a little wider than the floor so the first view is a district, not a neighbourhood. */
export const KWEEN_OPEN_FRAME_M = 18000;
/** Centre mark measured on the 2025-10-30 NAIP crop. Brief figure was 29.0201 N, 81.3000 W. */
export const FIELD: [number, number] = [-81.300012, 29.020078];
/** Long axis, clockwise from true north, toward the north end. Main stand is west. */
export const FIELD_BEARING_DEG = 2.61;
export const HANDOVER = 0.86;
export const STAGES = [
  { id: 'kween', caption: 'Cheminy, Kween District, Uganda.', sub: 'Below Mount Elgon.', start: 0, end: 0.068, capture: 0.035 },
  { id: 'uganda', caption: 'Uganda.', start: 0.068, end: 0.135, capture: 0.103 },
  { id: 'africa', caption: 'Africa.', start: 0.135, end: 0.199, capture: 0.175 },
  { id: 'arc', caption: 'Across the Atlantic.', start: 0.199, end: 0.264, capture: 0.234 },
  { id: 'usa', caption: 'United States.', start: 0.264, end: 0.32, capture: 0.295 },
  { id: 'florida', caption: 'Florida.', start: 0.32, end: 0.49, capture: 0.39 },
  { id: 'volusia', caption: 'Volusia County.', start: 0.49, end: 0.64, capture: 0.55 },
  { id: 'deland', caption: 'DeLand.', start: 0.64, end: 0.76, capture: 0.69 },
  { id: 'spec-martin', caption: 'Spec Martin Stadium.', sub: 'Home ground.', pair: true, start: 0.76, end: HANDOVER, capture: 0.85 },
  { id: 'handover', caption: 'Spec Martin Stadium.', sub: 'Home ground.', pair: true, start: HANDOVER, end: 1, capture: 0.93 },
] as const;
export function clamp(x: number) { return Math.max(0, Math.min(1, x)); }
export function smooth(x: number) { const t = clamp(x); return t*t*t*(t*(6*t-15)+10); }
// Nonzero endpoint speed keeps the descent continuous: one acceleration and deceleration per segment.
export function travel(x: number) { return 0.12 * clamp(x) + 0.88 * smooth(x); }
export function mercator([lon, lat]: readonly number[]): [number, number] {
  return [(lon+180)/360, (1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2];
}
export function lngLat([x,y]: readonly number[]): [number,number] {
  return [x*360-180, Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI];
}
export function groundMpp(lat: number, zoom: number) {
  return EARTH_CIRCUMFERENCE*Math.cos(lat*Math.PI/180)/(512*2**zoom);
}
export function zoomForMpp(lat: number, mpp: number) {
  return Math.log2(EARTH_CIRCUMFERENCE*Math.cos(lat*Math.PI/180)/(512*mpp));
}
/** Zoom where the shorter viewport side covers `metres` of ground at `lat`. */
export function zoomForShortSide(lat: number, width: number, height: number, metres: number) {
  return zoomForMpp(lat, metres / Math.min(width, height));
}
export function greatCircle(t: number): [number, number] {
  const unit = ([lon,lat]: number[]) => { const a=lat*Math.PI/180,b=lon*Math.PI/180; return [Math.cos(a)*Math.cos(b),Math.cos(a)*Math.sin(b),Math.sin(a)]; };
  const a=unit(KWEEN),b=unit(FIELD),w=Math.acos(a.reduce((s,v,i)=>s+v*b[i],0));
  const p=a.map((v,i)=>(v*Math.sin((1-t)*w)+b[i]*Math.sin(t*w))/Math.sin(w));
  return [Math.atan2(p[1],p[0])*180/Math.PI,Math.atan2(p[2],Math.hypot(p[0],p[1]))*180/Math.PI];
}
export function stageAt(t: number) { return STAGES.find(s=>t<s.end) ?? STAGES[STAGES.length-1]; }
export function cameraAt(tRaw: number, width: number, height: number) {
  const t=Math.min(HANDOVER,clamp(tRaw)), mobile=width<768;
  const finalMpp=mobile ? 0.40 : 0.32;
  const finalZoom=zoomForMpp(FIELD[1],finalMpp);
  const openZ=zoomForShortSide(KWEEN[1], width, height, KWEEN_OPEN_FRAME_M);
  // Stay inside the district JPEG, then pull out quickly to the globe tiles.
  const nearZ=openZ-Math.log2(1.15);
  const keys: {t:number; c:[number,number]; z:number}[]=[
    {t:0,c:KWEEN,z:openZ},
    {t:0.049,c:KWEEN,z:nearZ},
    {t:0.088,c:[32.4,1.4],z:zoomForShortSide(1.4,width,height,930000)},
    {t:0.118,c:[32.4,1.4],z:zoomForShortSide(1.4,width,height,1000000)},
    {t:0.166,c:[20,3],z:mobile?0.38:1.45},
    {t:0.192,c:[18,4],z:mobile?0.35:1.4},
    {t:0.234,c:greatCircle(0.5),z:mobile?0.3:1.2},
    {t:0.284,c:[-95,37],z:mobile?1.8:2.65},
    {t:0.31,c:[-77,30],z:mobile?2.6:3.2},
    {t:0.42,c:[-83.2,28.3],z:mobile?4.7:5.2},
    {t:0.56,c:[-81.18,29.05],z:mobile?7.4:8.0},
    {t:0.70,c:[-81.30,29.035],z:mobile?10.8:11.3},
    {t:0.77,c:FIELD,z:14.9},
    {t:HANDOVER,c:FIELD,z:finalZoom},
  ];
  let i=keys.findIndex(k=>k.t>=t); if(i<1)i=1;
  const a=keys[i-1],b=keys[i],p=travel((t-a.t)/(b.t-a.t));
  const am=mercator(a.c),bm=mercator(b.c);
  return {center:lngLat(am.map((v,j)=>v+(bm[j]-v)*p)),zoom:a.z+(b.z-a.z)*p,bearing:0,pitch:0,roll:0, width,height};
}
