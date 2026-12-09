import json,math,datetime
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parents[1];m=json.loads((P/'docs/ref/stadium/measurements.json').read_text());g=json.loads((P/'docs/ref/stadium/pitch-geometry.json').read_text())
D=math.pi/180; b=m['bearingDeg']*D; origin=m['origin'];mlat,mlon=m['metresPerDegree'];base=10
pitch_x=m['pitchOffsetEastM']
pitch_y=m['pitchOffsetNorthM']
penalty_line=m['pitch'][0]/2-16.5
# local coordinates x east across pitch, y north along pitch, z above turf.
def geo(x,y):return [origin[0]+(-x*math.sin(b)+y*math.cos(b))/mlat,origin[1]+(x*math.cos(b)+y*math.sin(b))/mlon]
def local(lat,lon):
 e=(lon-origin[1])*mlon;n=(lat-origin[0])*mlat;return [e*math.cos(b)-n*math.sin(b),e*math.sin(b)+n*math.cos(b)]
def camera(x,y,z,target=(pitch_x,pitch_y,0),fov=80,frame=0):
 dx,dy,dz=np.array(target)-[x,y,z];r=math.hypot(dx,dy);lat,lon=geo(x,y)
 return dict(frame=frame,position=[x,y,z],target=list(target),latitude=lat,longitude=lon,altitudeKm=(z+base)/1000,pan=(math.degrees(math.atan2(dx,dy))+m['bearingDeg'])%360,tilt=math.degrees(math.atan2(r,-dz)),fov=fov,roll=0)
def fov_for_axis(angle,axis):
 return angle if axis=='horizontal' else math.degrees(2*math.atan(math.tan(angle*D/2)*9/16))

def projection(k,points,dh=0,df=0,axis='horizontal'):
 c=np.array(k['position'],float);c[2]+=dh
 # Keep keyed rotation fixed for robust check, not retargeted after perturbation.
 f=np.array(k['target'])-np.array(k['position']);f=f/np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
 p=np.array(points)-c;dep=p@f;t=math.tan((fov_for_axis(k['fov'],axis)+df)*D/2);tx=t if axis=='horizontal' else t*16/9;ty=t*9/16 if axis=='horizontal' else t
 return np.column_stack([.5+(p@right)/dep/tx/2,.5-(p@up)/dep/ty/2]),dep
# Test a conservative bounding rectangle around every traced boundary vertex.
poly=np.array(m['outlineLocalM']);lo=poly.min(0);hi=poly.max(0);corners=[[lo[0],hi[1],0],[hi[0],hi[1],0],[hi[0],lo[1],0],[lo[0],lo[1],0]]
stands=[]
for name,rect,h in [('West stand',(288,117,377,515),9),('East stand',(736,123,813,515),9),('Press box',(208,273,284,376),18)]:
 x1,y1,x2,y2=[v*3 for v in rect];cx,cy=m['pixelCenter'];sx,sy=m['pixelsPerMetre']
 xy=[]
 for x,y in [(x1,y1),(x2,y1),(x2,y2),(x1,y2)]:
  dx=x-cx;dy=y-cy;xy.append([(dx*math.cos(b)+dy*math.sin(b))/sx,(dx*math.sin(b)-dy*math.cos(b))/sy])
 stands.append(dict(name=name,footprint=xy,height=h,heightStatus='assumed proxy, not measured'))
shots=[]
def add(id,kind,ks,time,frames=1,note=''):
 shots.append(dict(id=id,type=kind,keyframes=ks,timeUTC=time,frames=frames,fps=30,note=note))
# A 54.75-degree tilt balances the near/far envelope under height perturbation.
main=camera(-105,pitch_y,60,target=(-105+60*math.tan(54.75*D),pitch_y,0),fov=91)
add('TEST','GRAPHIC',[main],'20:40')
# Great-circle move, 60s global leg, 20s local landing. Reference positions are sampled once per rendered frame.
a=np.array([math.cos(1.13778*D)*math.cos(34.56028*D),math.cos(1.13778*D)*math.sin(34.56028*D),math.sin(1.13778*D)])
end=geo(-105,pitch_y);la,ln=end[0]*D,end[1]*D;v=np.array([math.cos(la)*math.cos(ln),math.cos(la)*math.sin(ln),math.sin(la)]);angle=math.acos(a@v)
def ease(t):
 # 10% acceleration/deceleration, constant speed in middle; integral of trapezoid velocity.
 e=.1
 if t<e:return t*t/(2*e*(1-e))
 if t>1-e:return 1-(1-t)**2/(2*e*(1-e))
 return (t-e/2)/(1-e)
fly=[]
for frame in range(2401):
 sec=frame/30
 if sec<=60:
  t=sec/60;u=ease(t);p=(math.sin((1-u)*angle)*a+math.sin(u*angle)*v)/math.sin(angle);lat=math.degrees(math.asin(p[2]));lon=math.degrees(math.atan2(p[1],p[0]))
  # smooth altitude profile, 900km start, 4200km peak, 2km at end; zero derivatives at junctions.
  smooth=lambda t:t*t*(3-2*t)
  z=900000*math.exp(math.log(4200000/900000)*smooth(t/.5)) if t<=.5 else 4200000*math.exp(math.log(2000/4200000)*smooth((t-.5)/.5))
  xy=local(lat,lon);k=camera(*xy,z,target=(*xy,0),fov=55,frame=frame);k.update(latitude=lat,longitude=lon,altitudeKm=(z+base)/1000,pan=main['pan'],tilt=0,globalView=True)
 else:
  t=(sec-60)/20;u=ease(t);z=2000*math.exp(math.log(60/2000)*u);k=camera(-105,pitch_y,z,fov=55+(main['fov']-55)*u,frame=frame)
  k['tilt']=main['tilt']*u
  # target for previz follows keyed tilt, target disabled in fly-in so explicit rotations win.
  k['target']=[-105+z*math.tan(k['tilt']*D),pitch_y,0]
 fly.append(k)
add('shot-0-prematch','MOVING',fly,'20:35',2400,'80 s from first to last key, frames 0–2400 inclusive. Longer than original 6 s to avoid an abrupt intercontinental move. Global Earth cannot be validated by a flat local plane. Camera Target OFF; keyed rotation.')
add('shot-2-teamsheet','GRAPHIC',[main.copy()],'20:40')
for id,xyz,fov,time,note in [('shot-3a-gripper',(-130,pitch_y,115),72,'20:52','High tactical, west.'),('shot-3b-mukwano',(120,pitch_y,80),80,'21:11','East reverse, REPLAY ONLY; west-facing backlight.'),('shot-3c-localization',(pitch_x,-150,85),80,'21:24','South behind goal.'),('18-yard-north',(-120,pitch_y+penalty_line,75),85,'20:52','West, aligned with northern penalty-area line; wide graphic angle.'),('18-yard-south',(-120,pitch_y-penalty_line,75),85,'20:52','West, aligned with southern penalty-area line; wide graphic angle.'),('behind-goal-north',(pitch_x,150,95),80,'21:24','North behind goal, replay.')]:add(id,'GRAPHIC',[camera(*xyz,fov=fov)],time,note=note)
turf_centre=np.array(m['turfCentroidLocalM'])
for id,start,sweep,frames,z,r,time in [('shot-5-secondhalf',225,16,240,160,220,'21:45'),('shot-8-fulltime',250,6,180,160,240,'22:35'),('ORBIT',270,360,3600,220,280,'20:35')]:
 ks=[]
 for f in range(0,frames+1):
  t=f/frames;u=t if id=='ORBIT' else ease(t);az=(start+sweep*u)*D
  ks.append(camera(*(turf_centre+[r*math.sin(az),r*math.cos(az)]),z,target=(*turf_centre,0),fov=73 if id=='ORBIT' else 65,frame=f))
 add(id,'MOVING',ks,time,frames,'Target on turf centre. '+('360° in 120 s, omit endpoint frame 3600; 3°/s constant orbital speed.' if id=='ORBIT' else 'Sampled eased arc; constant speed through middle 80%.'))
# Fixed aerial viewpoint turns from pitch through Woodland Blvd to Elizabeth Hall; no flying over unknown terrain.
townxy=local(29.03395,-81.303543);woodxy=local(29.0302208,-81.3034768)
ks=[]
for f in range(0,1801):
 t=ease(f/1800);tar=np.array([*turf_centre,0.])*(1-t)+np.array([*townxy,0])*t
 ks.append(camera(-40,-160,220,target=tar,fov=65,frame=f))
add('shot-6-homeend','MOVING',ks,'22:15',1800,'Fixed 220 m AGL aerial pan to Elizabeth Hall; Woodland Boulevard lies to its west. Target travels north; do not translate camera over town. Outside supplied texture is blank in previz.')
press=np.mean(stands[2]['footprint'],axis=0)
add('PANO-MAIN','PANO',[camera(*press,40,target=(pitch_x,pitch_y,0),fov=85)],'20:35',1,'360 spherical, largest offered 2:1 PNG. Previz shows a rectilinear inspection direction only.')
# Framing robust checks for every graphic, both possible FOV axes, fixed orientation.
for s in shots:
 if s['type']=='GRAPHIC':
  def minimum():
   vals=[]
   for dh in [-10,0,10]:
    for df in [-5,0,5]:
     for axis in ['horizontal','vertical']:
      uv,z=projection(s['keyframes'][0],corners,dh,df,axis);vals.append(float(min(uv.min(),(1-uv).min())) if min(z)>0 else -99)
   return min(vals)
  while minimum()<.05:s['keyframes'][0]['fov']+=1
  s['worstMargin']=minimum()
 else:s['worstMargin']=None
 if s['type']=='MOVING' and s['id']!='ORBIT':
  s['frames']+=1
 for k in s['keyframes']:
  k['verticalFov']=math.degrees(2*math.atan(math.tan(k['fov']*D/2)*9/16))
 # Peak rate from keyed rotations, shortest-angle unwrap; includes target-induced tilt.
 ks=s['keyframes'];rates=[]
 for k,l in zip(ks,ks[1:]):
  dt=(l['frame']-k['frame'])/30;dp=(l['pan']-k['pan']+180)%360-180;rates.append(math.hypot(dp,l['tilt']-k['tilt'])/dt)
 s['peakAngularSpeedDegSec']=max(rates,default=0)
 if s['id']=='shot-0-prematch':
  s['greatCirclePeakDegSec']=math.degrees(angle)/54
  s['greatCircleDistanceKm']=6371.0088*angle
 # Use the actual camera coordinates for the sun at each keyframe.
 def sun(k):
  phi=k['latitude']*D
  ha=((hour*60+minute+eq+4*k['longitude'])/4-180)*D
  el=math.asin(math.sin(phi)*math.sin(dec)+math.cos(phi)*math.cos(dec)*math.cos(ha))
  az=(math.degrees(math.atan2(math.sin(ha),math.cos(ha)*math.sin(phi)-math.tan(dec)*math.cos(phi)))+180)%360
  return az,math.degrees(el)

 hour,minute=map(int,s['timeUTC'].split(':'))
 date=datetime.datetime(2026,10,24,hour,minute,tzinfo=datetime.timezone.utc)
 day=date.timetuple().tm_yday
 gamma=2*math.pi/365*(day-1+(hour+minute/60-12)/24)
 eq=229.18*(.000075+.001868*math.cos(gamma)-.032077*math.sin(gamma)-.014615*math.cos(2*gamma)-.040849*math.sin(2*gamma))
 dec=.006918-.399912*math.cos(gamma)+.070257*math.sin(gamma)-.006758*math.cos(2*gamma)+.000907*math.sin(2*gamma)-.002697*math.cos(3*gamma)+.00148*math.sin(3*gamma)
 lighting=[sun(k) for k in ks]
 separations=[]
 sun_in_frame=[]
 for k,(az,el) in zip(ks,lighting):
  tilt=k['tilt']*D
  relative_az=(az-k['pan'])*D
  east=math.cos(el*D)*math.sin(relative_az)
  north=math.cos(el*D)*math.cos(relative_az)
  up=math.sin(el*D)
  forward=north*math.sin(tilt)-up*math.cos(tilt)
  vertical=north*math.cos(tilt)+up*math.sin(tilt)
  separations.append(math.degrees(math.acos(max(-1,min(1,forward)))))
  t=max(math.tan((k['fov']+5)*D/2),math.tan((k['verticalFov']+5)*D/2)*16/9)
  if el>=0 and forward>0 and abs(east/forward)<=t and abs(vertical/forward)<=t*9/16:
   sun_in_frame.append(k['frame'])
 s['sun']={
  'minimumOpticalAxisSeparation':min(separations),
  'azimuth':lighting[0][0],
  'elevation':lighting[0][1],
  'endAzimuth':lighting[-1][0],
  'endElevation':lighting[-1][1],
  'diskInRectilinearFrame':bool(sun_in_frame),
 }
# Add exact target coordinates to each key.
for s in shots:
 for k in s['keyframes']:
  lat,lon=geo(*k['target'][:2]);k['targetGeo']=[lat,lon,(base+k['target'][2])/1000]
result={'measurement':m,'pitch':g,'baseElevationAssumedM':base,'turfEnvelopeCorners':corners,'stands':stands,'shots':shots,'woodland':[29.0302208,-81.3034768],'elizabethHall':[29.03395,-81.303543]}
(P/'lab/previz/shots.json').write_text(json.dumps(result,indent=2))
print('\n'.join(f"{s['id']}: FOV {s['keyframes'][0]['fov']}, worst margin {s['worstMargin']}, peak angular speed {s['peakAngularSpeedDegSec']:.2f}" for s in shots))
