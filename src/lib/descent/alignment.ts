import {EARTH_CIRCUMFERENCE,FIELD,mercator} from './path';
export function groundOffset(lon:number,lat:number):[number,number]{
 const a=mercator(FIELD),b=mercator([lon,lat]),scale=EARTH_CIRCUMFERENCE*Math.cos(FIELD[1]*Math.PI/180);
 return [(b[0]-a[0])*scale,(b[1]-a[1])*scale];
}
export function aerialHeight(viewportHeight:number,mpp:number,fov=42){return viewportHeight*mpp/(2*Math.tan(fov*Math.PI/360));}
export function imageGroundBounds(bounds:readonly number[]){
 const nw=groundOffset(bounds[0],bounds[3]),se=groundOffset(bounds[2],bounds[1]);
 return {width:se[0]-nw[0],height:se[1]-nw[1],x:(nw[0]+se[0])/2,z:(nw[1]+se[1])/2};
}
