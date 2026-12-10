/** Original USDA NAIP COG, georeferenced from the GeoTIFF (not a screenshot). Requires approval of mirror. */
import fs from 'node:fs/promises';
import {fromUrl} from 'geotiff';
import proj4 from 'proj4';
import sharp from 'sharp';
import {FIELD,mercator,lngLat,EARTH_CIRCUMFERENCE,cameraAt,HANDOVER} from '../src/lib/descent/path.ts';
const index=JSON.parse(await fs.readFile('.tnm-naip-stac.json','utf8'));
const item=index.features.sort((a,b)=>b.properties.datetime.localeCompare(a.properties.datetime))[0];
const asset=item.assets.image.href;
const signed=await fetch(`https://planetarycomputer.microsoft.com/api/sas/v1/sign?href=${encodeURIComponent(asset)}`).then(r=>r.json());
if(!signed.href)throw Error('Anonymous public-data signing unavailable');
const tiff=await fromUrl(signed.href,{allowFullFile:false});const im=await tiff.getImage();
const origin=im.getOrigin(),res=im.getResolution(),geoKeys=im.getGeoKeys();
if(geoKeys.ProjectedCSTypeGeoKey!==26917||Math.abs(res[0])>.3048)throw Error('Unexpected source CRS/resolution');
proj4.defs('EPSG:26917','+proj=utm +zone=17 +datum=NAD83 +units=m +no_defs');
const center=mercator(FIELD),cos=Math.cos(FIELD[1]*Math.PI/180),unit=EARTH_CIRCUMFERENCE*cos;
// 3.5 km context crop supports the approach; only view-covering tiles are emitted.
const west=center[0]-1800/unit,east=center[0]+1800/unit,north=center[1]-1800/unit,south=center[1]+1800/unit;
const corners=[[west,north],[east,north],[east,south],[west,south]].map(p=>proj4('EPSG:4326','EPSG:26917',lngLat(p)));
const minx=Math.min(...corners.map(p=>p[0])),maxx=Math.max(...corners.map(p=>p[0])),miny=Math.min(...corners.map(p=>p[1])),maxy=Math.max(...corners.map(p=>p[1]));
const window=[Math.max(0,Math.floor((minx-origin[0])/res[0])-2),Math.max(0,Math.floor((maxy-origin[1])/res[1])-2),Math.min(im.getWidth(),Math.ceil((maxx-origin[0])/res[0])+2),Math.min(im.getHeight(),Math.ceil((miny-origin[1])/res[1])+2)];
console.log({item:item.id,origin,res,window});
const raster=await im.readRasters({window,samples:[0,1,2],interleave:true});const rw=window[2]-window[0],rh=window[3]-window[1];
function sample(mx,my,out,i){
 const [e,n]=proj4('EPSG:4326','EPSG:26917',lngLat([mx,my]));
 const px=(e-origin[0])/res[0]-window[0]-.5,py=(n-origin[1])/res[1]-window[1]-.5;
 const x=Math.floor(px),y=Math.floor(py),dx=px-x,dy=py-y;
 if(x<0||y<0||x+1>=rw||y+1>=rh)throw Error('Crop exceeds source coverage');
 for(let c=0;c<3;c++)out[i+c]=Math.round((1-dy)*((1-dx)*raster[(y*rw+x)*3+c]+dx*raster[(y*rw+x+1)*3+c])+dy*((1-dx)*raster[((y+1)*rw+x)*3+c]+dx*raster[((y+1)*rw+x+1)*3+c]));
}
const tileSets={};const all=new Set();
for(const [width,height] of [[1440,900],[390,844]]){
 const set=new Set();
 for(let j=0;j<=100;j++){
  const cam=cameraAt(.77+j/100*(HANDOVER-.77),width,height);
  const z=Math.min(19,Math.max(17,Math.round(cam.zoom+1))),n=2**z,world=512*2**cam.zoom;
  const c=mercator(cam.center),hw=width/world/2,hh=height/world/2;
  for(let y=Math.floor((c[1]-hh)*n);y<=Math.floor((c[1]+hh)*n);y++)for(let x=Math.floor((c[0]-hw)*n);x<=Math.floor((c[0]+hw)*n);x++){
   const key=`${z}/${y}/${x}`;set.add(key);all.add(key);
  }
 }
 tileSets[width]=[...set];
}
for(const key of all){const [z,y,x]=key.split('/').map(Number),n=2**z,buf=Buffer.alloc(256*256*3);
 for(let row=0;row<256;row++)for(let col=0;col<256;col++)sample((x+(col+.5)/256)/n,(y+(row+.5)/256)/n,buf,(row*256+col)*3);
 await fs.mkdir(`public/aerial/tiles/${z}/${y}`,{recursive:true});await sharp(buf,{raw:{width:256,height:256,channels:3}}).jpeg({quality:85}).toFile(`public/aerial/tiles/${key}.jpg`);
}
// Native-resolution north-up square for the R3F ground. Same reprojection as map tiles.
const size=2048,spacing=.30/unit,half=size*spacing/2,buf=Buffer.alloc(size*size*3);
for(let y=0;y<size;y++)for(let x=0;x<size;x++)sample(center[0]-half+(x+.5)*spacing,center[1]-half+(y+.5)*spacing,buf,(y*size+x)*3);
await sharp(buf,{raw:{width:size,height:size,channels:3}}).jpeg({quality:90}).toFile('public/aerial/handover.jpg');
const nw=lngLat([center[0]-half,center[1]-half]),se=lngLat([center[0]+half,center[1]+half]);
const bounds=[...lngLat([west,south]),...lngLat([east,north])];
const metadata={source:item.id,asset,date:item.properties.datetime,nativeMpp:Math.abs(res[0]),crs:geoKeys.ProjectedCSTypeGeoKey,origin,resolution:res,window,bounds,handoverBounds:[nw[0],se[1],se[0],nw[1]],handoverSize:size,handoverMpp:.30,field:FIELD,fieldBearing:null,licence:'USDA NAIP public domain',mirror:'Microsoft Planetary Computer; anonymous access, no account/API key',tiles:tileSets};
await fs.writeFile('public/aerial/metadata.json',JSON.stringify(metadata,null,2)+'\n');
console.log({tiles:all.size});
