import json, math
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parents[1];d=json.loads((P/'lab/previz/shots.json').read_text());tests=[]
def proj(k,p,dh=0,df=0,axis='horizontal'):
 c=np.array(k['position']);f=np.array(k['target'])-c;f=f/np.linalg.norm(f);r=np.cross(f,[0,0,1]);r=r/np.linalg.norm(r);u=np.cross(r,f);c=c+[0,0,dh];q=np.array(p)-c;z=q@f;t=math.tan(math.radians(k['fov' if axis=='horizontal' else 'verticalFov']+df)/2);tx=t if axis=='horizontal' else t*16/9;ty=t*9/16 if axis=='horizontal' else t;return [.5+(q@r)/z/tx/2,.5-(q@u)/z/ty/2],z
for s in d['shots']:
 if s['type']=='GRAPHIC':
  worst=1
  for dh in np.linspace(-10,10,21):
   for df in np.linspace(-5,5,11):
    for axis in ['horizontal','vertical']:
     for p in d['turfEnvelopeCorners']:
      uv,z=proj(s['keyframes'][0],p,dh,df,axis);assert z>0;worst=min(worst,*uv,*(1-v for v in uv))
  assert worst>=.05,(s['id'],worst)
  tests.append({'shot':s['id'],'worstMargin':worst})
  if s['id'] in ['TEST','shot-2-teamsheet']:
   y=d['measurement']['pitchOffsetNorthM']
   xs=[proj(s['keyframes'][0],[x,y,0])[0][0] for x in [-d['measurement']['pitch'][1]/2,d['measurement']['pitch'][1]/2]]
   assert max(abs(x-.5) for x in xs)<.03
 # proxy corner occlusion rays sampled every 0.1% (diagnostic, never claimed to validate real trees/mesh).
 risks=[]
 for k in s['keyframes'][::max(1,len(s['keyframes'])//120)]:
  for name,p in zip(['NW','NE','SE','SW'],d['turfEnvelopeCorners']):
   c=np.array(k['position']);q=c+(np.array(p)-c)*np.linspace(.001,.999,999)[:,None]
   for box in d['stands']:
    bounds=np.array(box['footprint']);lo=bounds.min(0);hi=bounds.max(0)
    hit=np.all((q[:,:2]>=lo)&(q[:,:2]<=hi),axis=1)&(q[:,2]>=0)&(q[:,2]<=box['height'])
    if any(hit):risks.append(box['name']+' / '+name)
 s['proxyCornerRisks']=sorted(set(risks))
orb=next(s for s in d['shots'] if s['id']=='ORBIT');ps=np.array([k['position'] for k in orb['keyframes']]);ps[:,:2]-=d['measurement']['turfCentroidLocalM'];assert len(ps)==3601;assert np.max(abs(np.linalg.norm(ps[:,:2],axis=1)-280))<1e-8;assert np.linalg.norm(ps[-1]-ps[0])<1e-8
angles=np.unwrap(np.arctan2(ps[:,0],ps[:,1]));assert abs(math.degrees(angles[-1]-angles[0])-360)<1e-8
# Full stadium conservative footprint includes all traced stands and space beyond turf.
worst=1
for k in orb['keyframes']:
 for x in [-85,65]:
  for y in [-80,80]:
   for z in [0,20]:
    for axis in ['horizontal','vertical']:
     for dh in [-10,10]:
      uv,dep=proj(k,[x,y,z],dh=dh,df=-5,axis=axis)
      assert dep>0
      worst=min(worst,*uv,*(1-v for v in uv))
assert worst>=.05,worst
fly=next(s for s in d['shots'] if s['id']=='shot-0-prematch')
assert fly['keyframes'][-1]['frame']==fly['frames']-1
for field in ['position','latitude','longitude','altitudeKm','tilt','pan','fov','verticalFov']:
 assert np.allclose(fly['keyframes'][-1][field],d['shots'][0]['keyframes'][0][field]),field
report={'graphicFraming':tests,'orbitFullStadiumWorstMargin':worst,'orbitFrames':3600,'orbitEndpointKey':3600,'orbitRenderedLastFrame':3599,'proxyCornerRisks':{s['id']:s['proxyCornerRisks'] for s in d['shots']},'limitations':['No verified obstacle heights or terrain elevation.','Global and town imagery not available in local plane.','±10m/±5deg test is conditional on the stated altitude baseline and camera model.']}
(P/'docs/previz/validation.json').write_text(json.dumps(report,indent=2));(P/'lab/previz/shots.json').write_text(json.dumps(d,indent=2));print(json.dumps(report,indent=2))
