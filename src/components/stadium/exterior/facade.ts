import * as T from "three";

// Shared finishes for the two ticket arcs, press box and west concourse.
// Positions and dimensions are metres. Keep the district in a single box
// batch, including the window panes and their recessed interiors.
export const finish = {
  render: 0,
  brick: 1,
  window: 2,
  occupied: 3,
  enamel: 4,
  lamp: 5,
  roof: 6,
  paving: 7,
  steel: 8,
  entry: 9,
  ticket: 10,
};

const varyings = `
varying vec3 buildingPoint, buildingNormal, sizeInMetres, facePoint;
varying float finishId;
`;

const lighting = `
uniform float afterDark;
uniform sampler2D speckle, streetSky, wallScan;
uniform bool hasSky, hasDetail;
float weather(vec2 p) { return texture2D(speckle,p/256.).r-.5; }
float cells(vec2 p) { return fract(52.982*fract(dot(p,vec2(.06711,.00583)))); }
float band(float x,float halfWidth,float blur){
  return 1.-smoothstep(halfWidth-blur,halfWidth+blur,abs(x));
}
vec3 city(vec3 r,vec3 p,float roughness){
  // A distant sky plus a little parallax from the nearby tree line.
  r=normalize(r+vec3(p.x,p.y-1.,p.z)*.008);
  vec3 env=hasSky ? textureLod(streetSky,equirectUv(r),roughness).rgb :
    mix(vec3(.064,.095,.072),vec3(.65,.77,.96),smoothstep(-.17,.19,r.y));
  return mix(env,env*vec3(.061,.088,.18),afterDark);
}

// Desk, terminal and seated staff sit at different depths behind the glass.
// Keep them inside the same pass as the pane and reflect the street over them.
vec3 ticketDesk(vec3 room,vec2 here,vec2 ray,float unit) {
  vec2 back=here+ray*1.84;
  float shelf=band(back.y+.085,.031,.022);
  vec2 sheet=back-vec2(.72,.26);
  float notice=band(sheet.x,.2,.016)*band(sheet.y,.255,.016);
  float line=band(mod(sheet.y,.071)-.036,.01,.011)*band(sheet.x,.15,.013);
  room=mix(room,vec3(.47,.413,.328)*(.73-.36*line),notice);
  room*=1.-.72*shelf;
  float side=unit<.5?-1.:1.;
  vec2 clerk=here+ray*.65-vec2(side*.16,-.08+.106*unit);
  // Trapezoidal shoulders narrow into a polo collar. Continue the torso
  // behind the worksurface from every angle, including high views.
  float width=.146+.072*smoothstep(.159,.247,-clerk.y)
            +.037*smoothstep(.24,.47,-clerk.y);
  float seam=abs(clerk.x)/width;
  float cut=-clerk.y-.122-.096*seam*seam;
  float uniformMask=smoothstep(-.012,.012,cut)*band(clerk.x,width,.012);
  float cuff=band(seam-.84,.23,.09)*smoothstep(.332,.421,-clerk.y);
  vec3 shirt=vec3(.006,.07,.042)*(.96+.62*clerk.y-.35*seam*seam);
  float vee=abs(clerk.x)*1.7-clerk.y;
  float collar=band(vee-.269,.026,.01)*step(-.262,clerk.y);
  shirt+=vec3(.05,.06,.038)*collar;
  shirt+=vec3(.24,.215,.179)*band(clerk.x+.099,.035,.012)*band(clerk.y+.28,.021,.008);
  vec3 skin=mix(vec3(.121,.054,.029),vec3(.37,.21,.118),fract(unit*5.23));
  shirt=mix(shirt,skin*.69,cuff);
  room=mix(room,shirt,uniformMask);
  float neck=band(clerk.x,.056,.015)*band(clerk.y+.123,.044,.016);
  room=mix(room,skin*.37,neck);
  vec2 head=(clerk-.025*ray)/vec2(.092,.122);
  float silhouette=1.-smoothstep(.94,1.06,length(head));
  head.x-=.23*(unit-.5)+.22*ray.x;
  float hair=smoothstep(.32,.56,head.y+head.x*head.x*.83+.13*unit);
  float sockets=band(abs(head.x)-.366,.155,.109)*band(head.y-.01,.046,.06);
  float lips=band(head.x,.233,.078)*band(head.y+.492,.046,.066);
  float shape=max(.29,.85+.21*head.y-.36*head.x*head.x-.47*sockets-.31*lips);
  vec3 face=mix(skin*shape,vec3(.018,.011,.008),hair);
  room=mix(room,face,silhouette);
  float desk=here.y+.594+.36*ray.y;
  room=mix(room,vec3(.093,.059,.04)+.09*band(desk,.015,.013),1.-smoothstep(.0,.02,desk));
  vec2 screen=here+.285*ray+vec2(.376*side,.332);
  float panel=band(screen.x,.226,.012)*band(screen.y,.152,.014);
  float stand=band(screen.x,.029,.01)*band(screen.y+.223,.086,.012);
  vec3 casing=vec3(.015,.02,.02)+.02*band(screen.y-.134,.012,.011);
  room=mix(room,casing,max(panel,stand));
  return room*mix(vec3(.61,.69,.77),vec3(1.13,.89,.64),afterDark);
}
// A ray from each point of glass intersects the office's side walls, back
// wall, floor or ceiling. The mullions and outer frames are real geometry.
vec3 glazing(vec3 p,vec3 n,vec3 eye,float lit){
  vec3 right=vec3(n.z,0.,-n.x);
  float facing=max(.08,dot(n,eye));
  vec2 ray=-vec2(dot(eye,right),eye.y)/facing;
  vec2 here=vec2(dot(facePoint,right),facePoint.y);
  vec2 halfRoom=max(vec2(1.32,1.47),.61*vec2(dot(sizeInMetres,abs(right)),sizeInMetres.y));
  vec2 side=(halfRoom-sign(ray)*here)/max(abs(ray),vec2(.001));
  float depth=min(2.34,min(side.x,side.y));
  vec2 hit=here+depth*ray;
  float unit=cells(floor((p-facePoint).xz*3.));
  float sideWall=step(side.x,depth);
  float ceiling=step(side.y,depth)*step(0.,ray.y);
  float floorHit=step(side.y,depth)*step(ray.y,0.);
  vec2 wall=vec2(mix(hit.x,depth,sideWall),hit.y);
  float cornice=band(wall.y-1.14,.053,.034);
  float trim=band(mod(wall.x,1.32)-.66,.033,.028);
  float board=band(wall.x+.29,.48,.044)*band(wall.y-.12,.41,.036);
  float led=ceiling*band(hit.x,.85,.055)*band(depth-1.46,.14,.037);
  float counter=step(hit.y,-.28)*(.54+.42*floorHit);
  vec3 room=vec3(.122,.129,.11)*(.7+.5*unit);
  room*=mix(vec3(1.),vec3(1.,.62,.28)*(1.4+.94*unit),lit*afterDark);
  room*=.82+.15*sideWall-.49*counter+.41*ceiling;
  room*=1.-.62*board-.15*trim-.32*cornice;
  room+=lit*vec3(1.,.79,.49)*(.046+.93*led);
  room*=mix(.39,lit*.96+.03,afterDark);
  bool ticket=finishId>9.5;
  bool passage=finishId>8.5 && !ticket;
  if(ticket)room=ticketDesk(room,here,ray,unit);
  if(passage){
    // The gate opens onto a darker concourse. Recess the painted band,
    // railings and lights by different amounts so they shift during orbit.
    float portal=band(hit.x,2.31,.04)*band(hit.y+.6,1.56,.04)*(1.-sideWall);
    vec3 corridor=mix(vec3(.03,.036,.032),vec3(.018,.051,.04),step(hit.y,-.687));
    corridor+=.039*band(hit.y+.687,.041,.01);
    corridor*=.74+.27*sideWall;
    corridor=mix(corridor,vec3(.004,.017,.012),portal);
    vec2 rail=here+1.23*ray;
    float bar=band(rail.y+1.27,.035,.023);
    float spindle=band(mod(rail.x+.81,1.62)-.81,.037,.025);
    room=mix(corridor,vec3(.09,.096,.083),max(bar,spindle*step(rail.y,-1.27)));
    float lamp=band(mod(hit.x+1.2,2.4)-1.2,.53,.029)*band(hit.y-1.19,.061,.031);
    room+=vec3(.693,.574,.375)*lamp;
  }else if(!ticket && sizeInMetres.y>1. && (p.y-facePoint.y)>2.5){
    // Partly lowered blinds with each bay at a different height.
    vec2 slats=here+.14*ray;
    float drop=slats.y-sizeInMetres.y*(unit*.61-.06);
    float blind=smoothstep(-.012,.012,drop);
    float lines=1.-smoothstep(.015,.082,fwidth(drop));
    vec3 fabric=vec3(.106,.111,.098)*(.95+.25*lines*cos(drop*83.));
    fabric*=mix(vec3(.73),vec3(1.38,.91,.53)*(.14+lit),afterDark);
    room=mix(room,fabric,blind);
    room*=1.-.55*band(drop,.016,.01);
  }
  // Soft bottom-edge occlusion behind the sill and a separate reflection
  // across the glass. Boxes on the street stay outside the virtual rooms.
  vec2 border=sizeInMetres.xy*.5-abs(here);
  border.x=dot(sizeInMetres,abs(right))*.5-abs(here.x);
  room*=.42+.58*smoothstep(0.,.126,min(border.x,border.y));
  vec3 r=reflect(-eye,n);
  r.x+=.025*(unit-.5);
  r.y+=.009*weather(p.xy*3.+p.z);
  vec3 outside=city(r,vec3(p.x-8.,p.y,p.z-72.),.21);
  if(ticket)outside*=.36; // Recessed under the arcade.
  if(passage)outside*=.09;
  float fresnel=pow(1.-min(facing,1.),4.);
  float grime=exp(-max(.0,min(border.x,border.y))*13.);
  outside*=1.-.56*grime;
  return room*(1.-.75*fresnel)+outside*(.34+.44*fresnel)+vec3(.003,.008,.01);
}

vec3 finishSurface(vec3 base){
  vec3 p=buildingPoint, n=normalize(buildingNormal);
  vec3 eye=normalize(cameraPosition-p);
  float material=floor(finishId+.5);
  float range=length(cameraPosition-p);
  float nearView=1.-smoothstep(72.,157.,range);
  vec2 uv=abs(n.y)>.74 ? p.xz : vec2(abs(n.x)>.707?p.z:p.x,p.y);
  float pixel=clamp(.55*length(fwidth(uv)),.006,.32);
  float broad=weather(uv*1.68), fine=weather(uv*28.);
  float age=weather(uv*vec2(7.,.68));
  float variation=.095*broad+.127*fine+.068*age;
  float ao=.79+.21*smoothstep(.02,1.2,p.y);
  float sun=1., glow=0.;
  float south=step(0.,p.z);
  float facade=abs(p.z);
  float runoff=0.;
  vec3 sky=vec3(.305,.373,.458)*(.88+.45*n.y);

  // Intersect the ray towards the sun with the overhangs at the ticket
  // office. The tread, columns and window wall share the same shadow.
  if (facade>79. && facade<100. && abs(p.x-4.)<29. && p.y<7.) {
    float dx=p.x-mix(2.,4.,south);
    bool centre=abs(dx)<10.48;
    float offset=centre ? dx : dx-sign(dx)*mix(19.5,20.,south);
    float width=centre ? mix(19.2,19.6,south) : mix(15.8,17.7,south);
    float wall=centre ? mix(82.4,91.4,south) : mix(82.2,93.45,south);
    float along=facade-wall;
    float spacing=(width-1.)/float(int((width-1.)/3.6+.5));
    float toColumn=mod(offset+.5*(width-1.)+.5*spacing,spacing)-.5*spacing;
    float toLamp=abs(toColumn)-.5*spacing;
    float shadeHeight=3.59-p.y;
    float below=step(.0,shadeHeight);
    float under=band(offset,.5*width+.06,.22)*band(along-.95,1.4,.42)*below;
    vec2 projected=vec2(offset-.95*shadeHeight,along+sign(p.z)*.58*shadeHeight);
    float cover=band(projected.x,.5*width+.2,.14)*band(projected.y-1.,1.24,.12)*below;
    sun*=1.-.98*cover;
    float column=length(vec2(toColumn,along-1.89));
    float foot=1.-smoothstep(.32,.76,column);
    ao*=1.-.48*foot*band(p.y,.23,.25);
    // Soft contact under limestone ledges and at the base of each column.
    float shaft=1.-smoothstep(.27,.49,column);
    ao*=1.-.34*shaft*band(p.y-.899,.02,.047);
    ao*=1.-.22*shaft*band(p.y-.711,.036,.056);
    ao*=1.-shaft*(.31*band(p.y-2.71,.064,.12)+.24*band(p.y-1.005,.03,.135));
    float lintel=band(toLamp,1.13,.056)*band(along-.23,.32,.16);
    ao*=1.-lintel*(.45*band(p.y-.945,.055,.134)+.21*band(p.y-2.594,.053,.12));
    ao*=1.-.32*band(p.y-.128,.05,.033)*band(along-2.737,.061,.104);
    ao*=1.-under*(.16+.29*exp(-max(0.,shadeHeight)*2.8));
    ao*=1.-.25*exp(-abs(along-.4)*1.55)*below;
    // The capitals, metal coping, and roof line all cast shallow reveals.
    float roofY=centre?mix(6.6,7.,south):mix(4.55,4.8,south);
    float rim=(1.-step(roofY-.29,p.y))*exp(-abs(roofY-.29-p.y)*3.4);
    ao*=1.-rim*.49;
    runoff=.81*exp(-abs(roofY-.31-p.y)*1.16)
       +.65*exp(-abs(p.y-3.54)*1.06)
       +.59*shaft*exp(-abs(p.y-2.78)*1.36)
       +.48*lintel*band(p.y-.845,.133,.144);
    if(centre && p.y>4.17 && p.y<5.8) {
      ao*=1.-.28*exp(-abs(p.y-5.7)*6.);
      glow+=.32*band(along-.42,.56,.3);
    }
    vec3 bulb=vec3(toLamp,p.y-3.34,along-1.29);
    float pool=1./(1.+dot(bulb,bulb*vec3(.69,.32,.85)));
    float edge=band(offset,.5*width,.69);
    glow+=edge*pool*below*(1.8+.8*dot(n.yz,normalize(vec2(.38,-.54))));
    glow+=.43*edge*exp(-abs(along-1.2)*.61)*band(p.y-1.43,1.45,.65);
    if (p.y<.28) {
      float baseJoint=length(max(abs(vec2(toColumn,along-1.89))-.324,vec2(0.)));
      ao*=1.-.45*(1.-smoothstep(.012,.186,baseJoint));
      float shift=clamp((1.89-along)/.58,0.,2.88);
      float columnShadow=length(vec2(toColumn-.95*shift,along+.58*shift-1.89));
      sun*=1.-.91*band(columnShadow,.45,.16);
    }
  }
  if (p.x< -56.77 && p.x> -61. && abs(p.z)<50.2) {
    float bay=mod(p.z+9.92,19.84)-9.92;
    bool entry=abs(bay)<4.34;
    float halfWidth=entry?4.26:3.6;
    float x=entry?bay:abs(bay)-9.92;
    float canopy=entry?4.69:3.91;
    float setback=entry?3.42:1.83;
    float y=canopy-p.y;
    float depth=-p.x-56.8;
    float shade=band(x+.58*y,halfWidth,.15)*step(0.,y)*step(depth+.95*y,setback);
    sun*=1.-.98*shade;
    ao*=1.-.34*exp(-abs(y)*1.2)*step(.01,y);
    ao*=1.-.35*exp(-abs(12.61-p.y)*2.)*step(p.y,12.61);
    float trim=mod(12.2-p.y,.69);
    float ribs=band(p.y-11.19,1.08,.06)*step(depth,.41);
    sun*=1.-.96*ribs*band(trim-.154,.171,.039);
    ao*=1.-.44*ribs*exp(-trim*6.);
    ao*=1.-.35*band(p.y-4.92,.06,.194)*step(depth,.37);
    float jamb=abs(abs(bay)-3.93);
    ao*=1.-.31*band(jamb,.23,.228)*step(depth,.115)*step(p.y,4.61);
    ao*=1.-.4*band(p.y-1.27,.071,.213)*band(x,3.54,.09)*float(!entry);
    runoff=.69*exp(-abs(5.05-p.y)*1.46)+.38*ribs+.55*exp(-abs(p.y-1.29)*2.);
    if(!entry){
      float pipe=mod(abs(p.z),19.84)-13.5;
      ao*=1.-.41*band(pipe,.105,.131)*band(p.y-1.92,1.94,.1)*step(depth,.134);
      runoff+=exp(-abs(p.y-.17)*1.97)*band(pipe,.29,.24);
    }else if(material==7.){
      float gate=mod(abs(bay)+.6834,1.02)-.51;
      vec2 delta=abs(vec2(gate,depth-.465))-vec2(.177,.318);
      ao*=1.-.71*(1.-smoothstep(.006,.213,length(max(delta,vec2(0.)))));
      ao*=1.-.29*exp(-4.*depth);
    }
    vec3 bulb=vec3(abs(x)-2.,y-.22,depth-setback*.69);
    glow+=step(.06,y)*(entry?2.6:1.12)/(1.+.65*dot(bulb,bulb));
    glow+=.35*band(p.y-8.,1.87,.58)*band(p.z,14.81,.14);
  }

  vec3 key=normalize(vec3(-.95,1.,.58));
  vec3 radiance=sky+sun*vec3(1.125,1.021,.882)*max(0.,dot(key,n));
  radiance=mix(radiance,sky*.242+vec3(1.,.65,.35)*glow,afterDark);
  if (nearView>0. && (material==2. || material==3. || material==9. || material==10.) && abs(n.y)<.1){
    vec3 room=glazing(p,n,eye,step(3.,material));
    return mix(base*radiance,room,nearView);
  }
  if (material==5.) return mix(base*radiance,base*1.36,afterDark);
  vec3 spec=vec3(0.);
  if(nearView>0.){
    // Independently sampled concrete and clay, packed by prepare-facade.
    // Sampling the porous finish twice breaks repeats over the long walls.
    float stone=hasDetail ? texture2D(wallScan,uv*.49).b-.51 : fine;
    float stain=weather(uv*vec2(2.75,.91));
    float streak=hasDetail ? texture2D(wallScan,uv*vec2(.91,.056)).b-.51 : age;
    float drip=clamp(.38+1.69*streak+.41*age+.53*stain,0.,1.);
    float damp=1.-smoothstep(.04,.37+.29*drip,p.y);
    float dirt=min(1.,.87*damp+runoff*drip);
    base*=1.-nearView*dirt*vec3(.368,.314,.308);
    if(material==0. || material==7.){
      variation+=1.28*stone+.14*stain;
      if(p.y<.31)variation-=.1*drip;
    }
    if(material==1. && abs(n.y)<.1){
      // Red Brick has twenty courses. Keep courses level across corners,
      // varying only the bond's horizontal phase between wall runs.
      vec2 clay=hasDetail ? texture2D(wallScan,uv/1.63+vec2(.128*floor(abs(dot(p,n))),0.)).rg : vec2(.54,.507);
      float mortar=1.-smoothstep(.186,.477,clay.r);
      vec3 tint=mix(vec3(1.07,.974,.879),vec3(1.09,1.94,2.36),mortar);
      base*=mix(vec3(1.),tint,nearView);
      variation+=2.61*(clay.g-.507)+.17*stain;
    }
    if(material==6. || material==4. || material==8.){
      vec3 r=reflect(-eye,n);
      float edge=1.-max(0.,dot(eye,n));
      float flash=max(0.,dot(r,key));
      float steel=step(7.5,material);
      variation+=.42*stone;
      spec=city(r,vec3(0.),3.)*(.038+edge*edge*.079+steel*.21);
      spec+=vec3(1.,.965,.86)*pow(flash,44.)*.19*sun*(1.-afterDark);
      if(material==6. || (material==4. && n.y>.75)){
        float axis=abs(n.x)>abs(n.z)?p.z:p.x;
        float rib=mod(axis+.26,.52)-.26;
        float strength=1.-smoothstep(.06,.24,pixel);
        float fold=band(rib,.017,pixel);
        float darkEdge=band(rib+.024,.024,pixel);
        variation+=strength*(.26*fold-.42*darkEdge)
           +.078*weather(vec2(floor(axis/.52+.5)*1.3,p.y*.7));
        variation+=.17*weather(vec2(axis*28.,p.y*.49))+.19*age;
        variation-=strength*.17*band(rib+.056,.062,.027)*drip;
      }
    }
    if(material==7.){
      vec2 joints=abs(fract(uv/1.19)-.5)*1.19;
      variation-=.35*band(min(joints.x,joints.y),.012,pixel);
    }
    // Small edge catches on trim, a little runoff and splash at the base.
    vec3 d=sizeInMetres*.5-abs(facePoint)+abs(n);
    float end=min(d.x,min(d.y,d.z));
    float rim=band(end,.011,pixel)*(.14+.11*age)*(1.-smoothstep(.03,.12,pixel));
    variation+=rim-.21*exp(-p.y*3.)*(1.+.8*age);
  }
  return (base*radiance+spec)*ao*(1.+nearView*clamp(variation,-.69,.68));
}
`;

export function makeFacade(night: boolean) {
  const pixels = new Uint8Array(256 * 256);
  let seed = 731;
  for (let j = 0; j < pixels.length; j++) {
    seed = (seed * 16807) % 2147483647;
    pixels[j] = seed % 256;
  }
  const grain = new T.DataTexture(pixels, 256, 256, T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipMapLinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  const uniforms = {
    afterDark: { value: night ? 1 : 0 },
    speckle: { value: grain },
    streetSky: { value: null as T.Texture | null },
    hasSky: { value: false },
    wallScan: { value: null as T.Texture | null },
    hasDetail: { value: false },
  };
  function coat(
    material: T.MeshBasicMaterial,
    kind: "masonry" | "roof" | "forecourt",
  ) {
    const instanced = kind === "masonry";
    material.customProgramCacheKey = () => "stadium-" + kind;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        varyings +
        (instanced ? "attribute float covering;\n" : "") +
        shader.vertexShader.replace(
          "#include <color_vertex>",
          "#include <color_vertex>\n" +
            (instanced
              ? `
        buildingPoint=(instanceMatrix*vec4(position,1.)).xyz;
        buildingNormal=normalize(mat3(instanceMatrix)*normal);
        sizeInMetres=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        facePoint=buildingPoint-instanceMatrix[3].xyz;
        finishId=covering;
      `
              : `
        buildingPoint=position;
        buildingNormal=normal;
        facePoint=vec3(0.);
        sizeInMetres=vec3(3.);
        finishId=${kind === "roof" ? "6." : "0."};
      `),
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\n" + varyings + lighting,
        )
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb=finishSurface(diffuseColor.rgb);",
        );
    };
  }
  return {
    coat,
    setReflection(texture: T.Texture | null) {
      uniforms.streetSky.value = texture;
      uniforms.hasSky.value = !!texture;
    },
    setDetail(texture: T.Texture | null) {
      uniforms.wallScan.value = texture;
      uniforms.hasDetail.value = !!texture;
    },
    dispose() {
      grain.dispose();
    },
  };
}
