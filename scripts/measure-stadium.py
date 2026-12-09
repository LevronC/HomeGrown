"""Reproducible image measurements. Manual seed locations; line centres fitted from image brightness."""
import json, math, xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter1d
P=Path(__file__).resolve().parents[1]
a=np.asarray(Image.open(P/'footage/raw/TOPDOWN/still.png').convert('RGB')).astype(float)
g=a.mean(2); contrast=g-gaussian_filter1d(g,9,axis=0)
# North goal through south goal, 21 transverse lines at 5-yard intervals.
# Every line sampled at 12 columns; seeds from direct visual inspection.
points=[]
for i in range(21):
 for x in np.linspace(1350,1980,12).astype(int):
  expected=277+i*67.5+(x-1300)*.011
  lo=int(expected-13);hi=int(expected+14)
  profile=contrast[lo:hi,x-3:x+4].mean(1)
  y=lo+np.argmax(profile)
  points.append([x,y,i*4.572])
pts=np.array(points); A=np.column_stack([np.ones(len(pts)),pts[:,0],pts[:,2]])
b=np.linalg.lstsq(A,pts[:,1],rcond=None)[0]; res=pts[:,1]-A@b
# sidelines sampled across the playing field, excluding lettering at the edges.
cx=g-gaussian_filter1d(g,8,axis=1); sides=[]
for y in np.linspace(300,1600,35).astype(int):
 for side,seed in [(0,1300),(1,2018)]:
  expected=seed-.011*(y-280); lo=int(expected-12); hi=int(expected+13)
  profile=cx[y-3:y+4,lo:hi].mean(0); x=lo+np.argmax(profile)
  sides.append([x,y,side*48.77])
sides=np.array(sides); B=np.column_stack([np.ones(len(sides)),sides[:,1],sides[:,2]])
bx=np.linalg.lstsq(B,sides[:,0],rcond=None)[0]; rx=sides[:,0]-B@bx
sy=b[2]/math.sqrt(1+b[1]**2); sx=bx[2]/math.sqrt(1+bx[1]**2)
# Hand traced grass-to-hardscape boundary, 1280x720 inspection coordinates, converted to original pixels.
outline=np.array([[450,7],[650,10],[677,35],[700,70],[717,115],[716,570],[706,614],[692,620],[400,618],[386,603],[386,150],[396,96],[418,44]])*3
# Conservative inscribed full rectangle excludes curved end caps. Not the boundary bounding box.
# Manual corners in image pixels; fit in metric axes below.
center=np.array([1653.,943.]); bearing=math.atan(b[1]); ux=np.array([math.cos(bearing),math.sin(bearing)]); uy=np.array([math.sin(bearing),-math.cos(bearing)])
def local(p):
 d=np.array(p)-center;return np.array([d@ux/sx,d@uy/sy]).T
poly=local(outline)
# Each horizontal section of this traced polygon is connected. For an aligned
# rectangle, intersect the turf widths at the two ends and every vertex in
# between. These breakpoints capture the narrowest span of each straight edge.
edges_end=np.roll(poly,-1,axis=0)
def section(y):
 starts=poly
 ends=edges_end
 use=(np.minimum(starts[:,1],ends[:,1])<=y)&(y<np.maximum(starts[:,1],ends[:,1]))
 starts,ends=starts[use],ends[use]
 x=starts[:,0]+(ends[:,0]-starts[:,0])*(y-starts[:,1])/(ends[:,1]-starts[:,1])
 if len(x)!=2:
  raise ValueError(f'Expected a continuous turf cross-section at {y:.3f} m')
 return float(min(x)),float(max(x))

def fit_pitch(runoff):
 candidates=[]
 for length in range(90,121):
  span=length+2*runoff
  for north in np.arange(poly[:,1].min()+span,poly[:,1].max(),.05):
   south=north-span
   samples=[south,north,*[y for y in poly[:,1] if south<y<north]]
   bounds=[section(y) for y in samples]
   left=max(bound[0] for bound in bounds)
   right=min(bound[1] for bound in bounds)
   width=min(90,math.floor(right-left-2*runoff))
   if width>=45:
    spare=right-left-2*runoff-width
    candidates.append((length*width,spare,length,width,(left+right)/2,(north+south)/2))
 return max(candidates)

_,spare,L,W,eastOffset,pitchOffset=fit_pitch(3)
_,_,safeL,safeW,safeX,safeY=fit_pitch(3.5)
# OSM boundary: align envelope centre only, preserve image/gridiron scale and north orientation.
r=ET.parse(P/'docs/ref/stadium/osm-map.xml').getroot(); nodes={n.attrib['id']:[float(n.attrib['lat']),float(n.attrib['lon'])] for n in r.findall('node')}
w=next(w for w in r.findall('way') if w.attrib['id']=='171896208'); geo=np.array([nodes[n.attrib['ref']] for n in w.findall('nd')][:-1])
lat0=(geo[:,0].max()+geo[:,0].min())/2;lon0=(geo[:,1].max()+geo[:,1].min())/2
phi=math.radians(lat0);den=math.sqrt(1-.00669437999014*math.sin(phi)**2)
mlat=6378137*(1-.00669437999014)/den**3*math.pi/180;mlon=6378137/den*math.cos(phi)*math.pi/180
# image outline envelope centre maps to OSM envelope centre, not the Wikipedia point.
pixmid=(outline.min(0)+outline.max(0))/2
origin=[lat0+(pixmid[1]-center[1])/sy/mlat,lon0+(center[0]-pixmid[0])/sx/mlon]
# Geographic mapping: image east +x, geographic north -image y.
def georef(x,y):
 v=ux*x+uy*y;return [origin[0]-v[1]/mlat,origin[1]+v[0]/mlon]
# Polygon centroid and midfield are distinct because the turf ends are irregular.
next_vertices=np.roll(poly,-1,axis=0)
cross=poly[:,0]*next_vertices[:,1]-next_vertices[:,0]*poly[:,1]
centroid=((poly+next_vertices)*cross[:,None]).sum(0)/(3*cross.sum())
turf_centre=georef(*centroid)
# Four usable turf rectangle corners; runoff rectangle is conservatively inside full irregular turf.
corners={k:georef(x+eastOffset,y+pitchOffset) for k,x,y in [('nw',-(W/2+3),L/2+3),('ne',W/2+3,L/2+3),('se',W/2+3,-L/2-3),('sw',-W/2-3,-L/2-3)]}
# Estimate OSM envelope agreement; absolute OSM accuracy is not a surveyed error bound.
osmsize=[(geo[:,1].max()-geo[:,1].min())*mlon,(geo[:,0].max()-geo[:,0].min())*mlat]
imagesize=[np.ptp(outline[:,0])/sx,np.ptp(outline[:,1])/sy]
result={'source':'TEST-main-camera (1).mp4','pixelCenter':center.tolist(),'pixelsPerMetre':[sx,sy],'bearingDeg':math.degrees(bearing),'lineFitRmsPx':float(np.sqrt(np.mean(res**2))),'lineFitRmsM':float(np.sqrt(np.mean(res**2))/sy),'sidelineFitRmsPx':float(np.sqrt(np.mean(rx**2))),'axisScaleDifferencePercent':float(100*(sx/sy-1)),'origin':origin,'turfCentroidLocalM':centroid.tolist(),'turfCentroidLatLon':turf_centre,'metresPerDegree':[mlat,mlon],'outlinePixels':outline.tolist(),'outlineLocalM':poly.tolist(),'envelopeDimensionsM':imagesize,'osmEnvelopeDimensionsM':osmsize,'pitch':[L,W],'pitchOffsetNorthM':pitchOffset,'pitchOffsetEastM':eastOffset,'spareWidthM':spare,'bufferedPitch':{'length':safeL,'width':safeW,'offsetEast':safeX,'offsetNorth':safeY,'runoffM':3.5},'usableTurfRectangle':[L+6,W+6],'corners':corners,'fullTurfEnvelopeCorners':{k:georef(x,y) for k,x,y in [('nw',poly[:,0].min(),poly[:,1].max()),('ne',poly[:,0].max(),poly[:,1].max()),('se',poly[:,0].max(),poly[:,1].min()),('sw',poly[:,0].min(),poly[:,1].min())]},'wikipediaTurfCentroidDifferenceM':math.hypot((turf_centre[0]-29.020124)*mlat,(turf_centre[1]+81.300010)*mlon),'wikipediaDifferenceM':math.hypot((origin[0]-29.020124)*mlat,(origin[1]+81.300010)*mlon),'gridlineObservations':pts.tolist(),'sidelineObservations':sides.tolist(),'lineFitCoefficients':b.tolist()}
(P/'docs/ref/stadium/measurements.json').write_text(json.dumps(result,indent=2));(P/'docs/ref/stadium/corners.json').write_text(json.dumps(corners,indent=2))
im=Image.open(P/'footage/raw/TOPDOWN/still.png').convert('RGB');d=ImageDraw.Draw(im);d.font=ImageFont.load_default(size=30)
def pix(x,y):return tuple(center+ux*x*sx+uy*y*sy)
d.line([tuple(p) for p in outline]+[tuple(outline[0])],fill='cyan',width=7)
for l,w,color in [(L+6,W+6,'orange'),(L,W,'white')]:
 q=[pix(eastOffset-w/2,l/2+pitchOffset),pix(eastOffset+w/2,l/2+pitchOffset),pix(eastOffset+w/2,-l/2+pitchOffset),pix(eastOffset-w/2,-l/2+pitchOffset)];d.line(q+[q[0]],fill=color,width=6)
d.line([pix(eastOffset-W/2,pitchOffset),pix(eastOffset+W/2,pitchOffset)],fill='white',width=5)
# Draw full regulation area outlines and circle in fitted soccer coordinates.
def line(q):d.line([pix(x+eastOffset,y+pitchOffset) for x,y in q],fill='white',width=4)
line([(9.15*math.cos(t),9.15*math.sin(t)) for t in np.linspace(0,2*math.pi,180)])
for sign in [-1,1]:
 for hw,depth in [(9.16,5.5),(20.16,16.5)]:
  line([(-hw,sign*L/2),(-hw,sign*(L/2-depth)),(hw,sign*(L/2-depth)),(hw,sign*L/2)])
 px,py=pix(eastOffset,sign*(L/2-11)+pitchOffset);d.ellipse((px-5,py-5,px+5,py+5),fill='white')
 # penalty arc only outside penalty area
 angles=np.linspace(0,2*math.pi,361);arc=[(9.15*math.cos(t),sign*(L/2-11)+9.15*math.sin(t)) for t in angles]
 run=[]
 for point in arc:
  if abs(point[1])<L/2-16.5:run.append(point)
  elif run:line(run);run=[]
 if run:line(run)
for x in [-W/2,W/2]:
 for y in [-L/2,L/2]:
  pts=[(x+math.cos(t),y+math.sin(t)) for t in np.linspace(0,2*math.pi,361) if abs(x+math.cos(t))<=W/2 and abs(y+math.sin(t))<=L/2]
  line(pts)

x,y=pix(eastOffset,pitchOffset);d.ellipse((x-12,y-12,x+12,y+12),fill='red')
d.rectangle((70,1900,1800,2090),fill='black');d.line((100,1970,100+20*sx,1970),fill='white',width=9);d.text((100,2000),f'20 m | cyan: turf | orange: runoff rectangle | white: {L} x {W} m pitch',fill='white')
d.line((3600,400,3600,200),fill='yellow',width=12);d.polygon([(3600,170),(3575,220),(3625,220)],fill='yellow');d.text((3570,140),'N',fill='yellow')
im.save(P/'docs/ref/stadium/topdown-annotated.png')
print(json.dumps({k:v for k,v in result.items() if k not in ['gridlineObservations','sidelineObservations','outlinePixels','outlineLocalM']},indent=2))
