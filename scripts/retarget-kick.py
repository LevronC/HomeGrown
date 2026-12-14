"""Extract articulated segment directions from CMU Graphics Lab soccer trial 10_01 at 120 Hz."""
from pathlib import Path
import json, re
import numpy as np
from scipy.spatial.transform import Rotation
base=Path(".cache/athlete")
asf=(base/"10.asf").read_text()
bones={}
for block in asf.split(":bonedata")[1].split(":hierarchy")[0].split("begin")[1:]:
    info={line.split()[0]:line.split()[1:] for line in block.splitlines() if line.strip()}
    basis=Rotation.from_euler("xyz",list(map(float,info["axis"][:3])),degrees=True).as_matrix()
    bones[info["name"][0]]=basis,np.array(info["direction"],float)*float(info["length"][0]),info.get("dof",[])
parents={}
for line in asf.split(":hierarchy")[1].splitlines():
    row=line.split()
    for child in row[1:]: parents[child]=row[0]
frames=[]
for frame in re.split(r"(?m)^\d+\n",(base/"10.amc").read_text())[1:]:
    data={line.split()[0]:list(map(float,line.split()[1:])) for line in frame.splitlines() if line}
    rotations={"root":Rotation.from_euler("xyz",data["root"][3:],degrees=True).as_matrix()}
    pos={"root":np.array(data["root"][:3])*.0564444}
    for child,parent in parents.items():
        basis,offset,dof=bones[child]
        angles=dict(zip(dof,data.get(child,[])))
        delta=Rotation.from_euler("xyz",[angles.get(k,0) for k in ("rx","ry","rz")],degrees=True).as_matrix()
        rotations[child]=rotations[parent]@basis@delta@basis.T
        pos[child]=pos[parent]+rotations[child]@offset*.0564444
    frames.append(pos)
feet=np.array([[p[s+"foot"] for s in "rl"] for p in frames])
speeds=np.linalg.norm(np.diff(feet,axis=0),axis=-1)*120
hit,side=np.unravel_index(speeds.argmax(),speeds.shape)
assert hit==596 and side==0
# Frame 599 crosses the ball plane. The runner faces local -Z.
axes=["lowerback","thorax","lfemur","ltibia","lfoot","rfemur","rtibia","rfoot","lhumerus","lradius","rhumerus","rradius"]
clip=[]
for pos in frames[551:648:2]:
    row=[]
    for name in axes:
        v=pos[name]-pos[parents[name]]
        row.extend((v/np.linalg.norm(v)*[-1,1,-1]).round(4).tolist())
    clip.append(row)
Path("src/components/stadium/kick.json").write_text(json.dumps(clip,separators=(",",":"))+"\n")
