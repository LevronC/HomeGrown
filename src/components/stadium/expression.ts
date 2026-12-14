import * as T from "three";

// Same clock as the skeleton. A quick close, a brief hold and a slower opening.
// Offsets are intentionally unequal, including an occasional double blink.
const blinks = [1.88, 5.66, 8.83, 9.22, 13.71, 17.08, 22.5];
export function blinkAt(t: number) {
  const phase = t % 25.61;
  for (const offset of blinks) {
    const age = phase - offset;
    if (age >= 0 && age < 0.215)
      return (
        T.MathUtils.smoothstep(age, 0, 0.069) *
        (1 - T.MathUtils.smoothstep(age, 0.093, 0.215))
      );
  }
  return 0;
}

export function facialMotion() {
  const blink = { value: 0 },
    smile = { value: 0 },
    focus = { value: 0 },
    gaze = { value: 0 },
    cheek = { value: 0 },
    lift = { value: 0 },
    breath = { value: 0 };
  let greeting = 0,
    headTurn = 0,
    settle = 0,
    opening = 0,
    response = 0;
  // Short glances, followed by a much smaller movement of the head.
  const looks = [0, 0.64, 0.18, -0.39, -0.75, 0.06, 0.29, -0.17, 0.1];
  return {
    uniforms: { blink, smile, focus, breath, gaze, cheek, lift },
    get cornerLift() {
      return (smile.value - response) * 0.85 + 0.055 * lift.value;
    },
    get opening() {
      return opening;
    },
    get headTurn() {
      return headTurn;
    },
    update(
      t: number,
      dt: number,
      run: number,
      kick: number,
      waving: boolean,
      strike?: number,
      greet = 0,
    ) {
      const liningUp = strike !== undefined && strike >= -0.54 && strike < 0.67;
      const celebrating =
        strike !== undefined && strike >= 0.76 && strike < 2.6;
      greeting = waving ? greeting + dt : 0;
      const effort = Math.max(run, Math.abs(kick), liningUp ? 1 : 0);
      const joy = celebrating
        ? 1
        : waving
          ? 0.75 - 0.55 * T.MathUtils.smoothstep(greeting, 1.4, 3.8)
          : greet * (0.955 + 0.043 * Math.cos(t * 3.6));
      // Small, closed-mouth changes at rest. A sustained grin is reserved for goals.
      const ease = T.MathUtils.smoothstep(
        Math.sin(t * 0.97 + 0.3 * Math.sin(t * 1.11)),
        0.38,
        0.97,
      );
      settle = T.MathUtils.damp(
        settle,
        (1 - effort) * (1 - joy) * ease,
        3.5,
        dt,
      );
      const beat = t * 0.65 + 0.21 * Math.sin(t * 2.13);
      const glance =
        (looks[Math.floor(beat) % looks.length] + 0.046 * Math.sin(t * 8.4)) *
        (1 - effort);
      gaze.value = T.MathUtils.damp(gaze.value, glance, 20, dt);
      headTurn = T.MathUtils.damp(headTurn, -glance * 0.064, 3.1, dt);
      lift.value = T.MathUtils.damp(
        lift.value,
        (0.35 * Math.sin(t * 1.83) + 0.23 * Math.sin(t * 0.73)) * (1 - effort),
        6,
        dt,
      );
      blink.value = liningUp ? 0 : blinkAt(t);
      smile.value = T.MathUtils.damp(
        smile.value,
        joy * (1 - effort) + 0.14 * settle * (1 - effort) * (1 - joy),
        6,
        dt,
      );
      focus.value = T.MathUtils.damp(focus.value, effort, 9, dt);
      // One side leads by a fraction of a second and relaxes first.
      response = T.MathUtils.damp(response, smile.value, 11, dt);
      // The corners move before the lips separate. Seal them first
      // when the smile fades, then let the cheek pads settle.
      const openingTarget =
        T.MathUtils.smoothstep(smile.value, 0.37, 0.96) *
        (0.946 + 0.054 * Math.sin(t * 4.32 + Math.sin(t * 2.17)));
      opening = T.MathUtils.damp(
        opening,
        openingTarget,
        openingTarget > opening ? 10 : 21,
        dt,
      );
      // Cheeks relax after the lips. Breathing recovers over several strides.
      cheek.value = T.MathUtils.damp(cheek.value, smile.value, 8, dt);
      const inhale =
        0.52 + 0.36 * Math.sin(4.61 * t + 0.32 * Math.sin(1.7 * t));
      breath.value = T.MathUtils.damp(
        breath.value,
        run * inhale * (1 - joy),
        run > 0.1 ? 10 : 3.5,
        dt,
      );
    },
  };
}

// Positions in the 360 x 450 portrait. The mouth and eyes have separate
// closures so a blink doesn't affect the brows or a smile.
export const faceUniforms = `
 uniform float blink, smile, cheek, focus, breath, gaze, lift;
 varying vec3 rest;
 varying float insideLip;
`;
export const colourFace = `
 float row=(1.-vMapUv.y)*450.;
 float dx=vMapUv.x*360.-182.;
 float x=abs(dx);
 float y=row;
 float sx=dx;
 float mouthMask=(1.-smoothstep(25.,38.,x))*(1.-smoothstep(13.,25.,abs(row-212.)));
 // Each lip samples its own half of the portrait. The geometry handles
 // separation, so neither the lip colour nor the teeth slide as the jaw opens.
 float edge=row-211.;
 float arch=min(1.,x*x/784.);
 float upper=205.-1.5*arch;
 float lower=218.6-6.5*arch;
 float lipY=edge<0.?upper+edge*.8:lower+edge*.86;
 y=mix(row,lipY,mouthMask);
 float seamShade=1.-smoothstep(.36,1.4,abs(edge));
 float grin=smile*smile*(3.-2.*smile);
 float eyeX=dx<0.?-30.:32.;
 float eyeY=dx<0.?148.5:151.;
 float ex=(dx-eyeX)/15.6;
 float ey=row-eyeY+abs(ex)*.55;
 float socket=(1.-smoothstep(.78,1.26,abs(ex)))*(1.-smoothstep(6.,11.,abs(ey)));
 float brow=(1.-smoothstep(5.,13.,abs(row-(eyeY-16.))))*(1.-smoothstep(.8,1.5,abs(ex)));
 y+=brow*(lift+cheek*.85-focus*(2.25-.032*x));
 y+=socket*(ey*(focus*.16+cheek*.12)+cheek*.54);
 // Unwrap the outer cheek along the head arc. Use rest coordinates so
 // the skin detail stays attached during jaw motion and head rotation.
 float malar=smoothstep(156.,176.,row)*(1.-smoothstep(203.,229.,row));
 float outer=smoothstep(32.,62.,x)*malar;
 sx+=sign(dx)*outer*(x-32.)*.19;
 vec2 coord=vec2((182.+sx)/360.,1.-y/450.);
 // Use the continuous portrait gradients across the split lip line.
 vec3 sampleColor=textureGrad(map,coord,dFdx(vMapUv),dFdy(vMapUv)).rgb;
 sampleColor=mix(sampleColor,vec3(.032,.006,.006),seamShade*mouthMask*(.86-.35*grin));
 float corner=(1.-smile)*mouthMask*exp(-.025*(x-28.)*(x-28.)-.013*(row-204.)*(row-204.));
 sampleColor=mix(sampleColor,vec3(.117,.034,.026),corner*.67);
 float crease=row-eyeY+1.25*ex*sign(dx)-.64-(3.58-.85*cheek-.38*focus)*(1.-ex*ex);
 float lidEdge=6.7*(1.-blink)*(1.-min(1.,ex*ex));
 float cover=socket*smoothstep(0.,.14,blink)*(1.-smoothstep(-.5,.65,crease+lidEdge));
 cover=max(cover,socket*smoothstep(.68,.98,blink));
 vec3 lidTone=texture2D(map,vec2((182.+dx)/360.,1.-(eyeY-10.+clamp(ey*.24,-2.,1.))/450.)).rgb;
 lidTone=mix(lidTone,vec3(.20,.068,.042),.55);
 lidTone*=1.-.84*(1.-smoothstep(.36,1.45,abs(crease+lidEdge)));
 sampleColor=mix(sampleColor,lidTone,cover);
 // Suppress the portrait's broad studio lighting while retaining small-scale
 // changes in pigmentation. Preserve contrast around eyes, brows and lips.
 vec3 skin=vec3(.181,.057,.033);
 vec3 lumaWeights=vec3(.299,.587,.114);
 float broad=dot(textureLod(map,coord,5.).rgb,lumaWeights);
 float lit=dot(sampleColor,lumaWeights);
 float side=smoothstep(.004,.055,rest.z)*(1.-smoothstep(46.,62.-4.*malar-5.*smoothstep(185.,213.,row),abs(sx)));
 side*=smoothstep(58.,82.,row)*(1.-smoothstep(232.,254.,row));
 float lip=(1.-smoothstep(20.,32.,x))*(1.-smoothstep(8.,17.,abs(edge)));
 float nostril=(1.-smoothstep(13.,23.,x))*(1.-smoothstep(2.,6.,abs(row-187.)));
 float preserve=max(max(brow*.67,socket*(.68-.54*cover)),max(lip*(.71+.22*grin),nostril*.72));
 float attenuation=clamp(pow(.11/(.018+broad),.39),.53,1.28);
 vec3 base=sampleColor*attenuation;
 float hotspot=smoothstep(.15,.53,lit);
 base=mix(base,skin,.19+.26*hotspot);
 base+=vec3(.011,.003,.002)*(1.-smoothstep(.01,.075,lit));
 vec3 albedo=mix(base,sampleColor*.9,preserve);
 float lipSkin=lip*(1.-seamShade)*(1.-.42*grin);
 albedo=mix(albedo,albedo*vec3(.66,.62,.57)+vec3(.017,.003,.002),lipSkin);
 // Reduce baked studio highlights across the zygomatic arch. Blend
 // towards local pigmentation where the portrait turns out of view.
 float pad=malar*smoothstep(21.,37.,x)*(1.-smoothstep(55.,68.,x));
 vec3 localTone=textureLod(map,coord,3.2).rgb*attenuation;
 albedo=mix(albedo,skin*.65+min(localTone,skin*1.6)*.35,pad*(.26+.46*hotspot)+outer*.23);
 // Trace the opening between the lids independently of the iris.
 // The lower lid rises with the cheek and the upper lid covers the cornea.
 float outward=ex*sign(dx);
 float curve=max(0.,1.-ex*ex);
 float eyeLine=row-eyeY+1.25*outward-.64;
 float topLid=(-3.12+.57*focus+.24*cheek)*curve;
 float lowLid=(3.58-.85*cheek-.38*focus)*curve;
 topLid=mix(topLid,lowLid,blink);
 float aa=clamp(fwidth(eyeLine)*.6,.38,1.4);
 float slit=min(eyeLine-topLid,lowLid-eyeLine);
 float cornea=smoothstep(-aa,aa,slit)*(1.-smoothstep(.8,1.,abs(ex)))*(1.-smoothstep(.84,1.,blink));
 if(socket>0. && cornea>0.){
   vec2 pupil=vec2(dx-eyeX+2.75*gaze+.39*sign(dx),row-eyeY-1.13+.41*lift-.27*focus+.22*cheek);
   float r=length(pupil);
   float rim=1.-smoothstep(5.36-aa,5.72+aa,r);
   float fibre=sin(atan(pupil.y,pupil.x+.0001)*37.+r*1.4);
   vec3 brown=vec3(.056,.022,.009)*(.82+.18*fibre+.22*pupil.y);
   brown=mix(vec3(.006,.003,.003),brown,smoothstep(2.,2.68,r)*(1.-smoothstep(4.2,5.5,r)));
   vec3 sclera=mix(vec3(.42,.345,.32),vec3(.145,.048,.039),smoothstep(.4,.94,abs(ex)));
   vec3 eye=mix(sclera,brown,rim)*(.24+.76*smoothstep(0.,4.45,eyeLine-topLid));
   vec2 glint=pupil+vec2(1.3-.66*gaze,1.04);
   eye+=vec3(.84,.89,.98)*exp(-dot(glint,glint)*1.74);
   eye+=vec3(.038,.047,.064)*exp(-.52*pow(abs(pupil.y+1.9),2.))*rim;
   eye+=vec3(.09)*exp(-3.*abs(lowLid-eyeLine-.58));
   albedo=mix(albedo,eye,cornea);
 }
 albedo*=1.-.45*socket*(1.-smoothstep(.22,1.16,abs(eyeLine-topLid)));
 // Stable, sub-millimetre grain in head space, attenuated at distance.
 float grain=fract(52.982*fract(dot(floor(rest.xy*1650.+rest.z*644.),vec2(.06711,.005837))))-.5;
 float detail=1.-smoothstep(.0005,.0025,length(fwidth(rest)));
 float pore=grain*detail*(1.-preserve);
 float creaseShade=cheek*exp(-.045*(x-18.-.49*(row-184.))*(x-18.-.49*(row-184.))-.004*(row-195.)*(row-195.));
 diffuseColor.rgb=mix(skin,albedo*(1.-.2*creaseShade),side)*(1.+.072*pore);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.002,.003),smoothstep(0.,1.2,insideLip));
 if(!gl_FrontFacing)diffuseColor.rgb=vec3(.014,.002,.003);
`;

export const skinFinish = `
 float forehead=1.-smoothstep(9.,36.,abs(row-106.));
 float bridge=(1.-smoothstep(8.,24.,x))*(1.-smoothstep(13.,30.,abs(row-165.)));
 float wetness=side*max(.35*lip,.41*cornea);
 roughnessFactor=clamp(.8-side*(.085*forehead+.12*bridge)-.32*wetness+.07*pore,.42,.9);
`;
