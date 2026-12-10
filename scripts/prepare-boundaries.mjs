import {read} from 'shapefile';
import fs from 'node:fs';
// Douglas-Peucker, in degrees; retain all polygon rings and close each ring.
function simplify(points,tolerance){
 if(points.length<4)return points;
 const sq=tolerance*tolerance;
 function recurse(a,b,out){let max=sq,idx=-1;const [x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y,d=dx*dx+dy*dy;
 for(let i=a+1;i<b;i++){const q=points[i],t=d?Math.max(0,Math.min(1,((q[0]-x)*dx+(q[1]-y)*dy)/d)):0;const v=(q[0]-x-t*dx)**2+(q[1]-y-t*dy)**2;if(v>max){max=v;idx=i;}}
 if(idx>=0){recurse(a,idx,out);out.push(points[idx]);recurse(idx,b,out);}}
 const out=[points[0]];recurse(0,points.length-1,out);out.push(points.at(-1));return out.length>=4?out:points;
}
for(const [name,file,id,tol] of [['florida','states/tl_2025_us_state','12',.003],['volusia','counties/tl_2025_us_county','12127',.0003],['deland','places/tl_2025_12_place','1216875',.00005]]){
 const data=await read(`.cache/source/${file}.shp`);const f=data.features.find(f=>f.properties.GEOID===id);
 if(!f)throw Error(`No ${id}: ${data.features.filter(f=>f.properties.NAME?.includes('DeLand')).map(f=>f.properties.GEOID)}`);
 const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 const lines=polygons.flatMap(p=>p.map(r=>simplify(r,tol).map(v=>v.map(n=>+n.toFixed(6)))));
 const out={type:'FeatureCollection',features:lines.map(coordinates=>({type:'Feature',properties:{name,geoid:id},geometry:{type:'LineString',coordinates}}))};
 fs.writeFileSync(`public/geo/${name}.json`,JSON.stringify(out));console.log(name,JSON.stringify(out).length);
}
