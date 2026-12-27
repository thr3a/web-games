// 日差しがガラスを通って床や柱に落とす色と、床への窓の映り込み。

import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { SUN_DIRECTIONS, SUN_MAP } from './lightGrid';
import { loadImage } from './loadImage';
import type { Lighting } from './types';

const SUN_MAP_URL = '/sagrada/sun.webp';

export const glslNumber = (value: number) => (Number.isInteger(value) ? `${value}.` : String(+value.toFixed(5)));

const { wide, tall, z, y, wall, far, apse, transept, pictures } = SUN_MAP;

let sunPixels: Uint8ClampedArray | null = null;

export const loadSunMap = async () => {
  if (!sunPixels) {
    try {
      const image = await loadImage(SUN_MAP_URL);
      if (image.width !== wide || image.height !== tall * pictures) return;
      const canvas = document.createElement('canvas');
      canvas.width = wide;
      canvas.height = tall * pictures;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0);
      sunPixels = context.getImageData(0, 0, wide, tall * pictures).data;
    } catch {
      sunPixels = null;
    }
  }
};

const SUN_PICTURE_BYTES = wide * tall * 4;

export const sunTexture = (lighting: Lighting) => {
  if (!sunPixels || lighting === 'evening') return null;
  const offset = (lighting === 'daylight' ? 0 : 2) * SUN_PICTURE_BYTES;
  const pixels = new Uint8Array(sunPixels.subarray(offset, offset + SUN_PICTURE_BYTES));
  for (let i = 0; i < SUN_PICTURE_BYTES; i += 4) {
    pixels[i + 3] = sunPixels[offset + SUN_PICTURE_BYTES + i];
  }
  const texture = new DataTexture(pixels, wide, tall);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
};

const WALL_PICTURES = pictures - 4;

export const wallsTexture = () => {
  if (!sunPixels) return null;
  const texture = new DataTexture(
    new Uint8Array(sunPixels.subarray(4 * SUN_PICTURE_BYTES, pictures * SUN_PICTURE_BYTES)),
    wide,
    tall * WALL_PICTURES
  );
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
};

export const sunShader = (lighting: Lighting) => {
  const direction = SUN_DIRECTIONS[lighting === 'daylight' ? 'sunDay' : 'sunGolden'];
  return `
uniform sampler2D sunMap;
/** What the sun gives a face at p that looks along n, as the color of the glass it came through. */
vec3 sunny(vec3 p,vec3 n){
  const vec3 d=vec3(${direction.map(glslNumber).join(',')});
  float c=dot(n,d),s=(${glslNumber(Math.sign(direction[0]) * wall)}-p.x)/d.x;
  if(c<=0.||s<0.)return vec3(0.);
  vec3 q=p+d*s;
  vec2 at=vec2((q.z-(${glslNumber(z[0])}))/${glslNumber(z[1] - z[0])},(${glslNumber(y[1])}-q.y)/${glslNumber(y[1] - y[0])});
  if(at.x<0.||at.x>1.||at.y<0.||at.y>1.)return vec3(0.);
  // Cast glass scatters: the farther the light has come, the softer its patches.
  float lod=log2(max(1.,s*.013*DOTS)),o=exp2(lod)*.6/float(WIDE);
  vec4 l=textureLod(sunMap,at,0.);
  vec3 e=textureLod(sunMap,at+vec2(o,o*UP),lod).rgb+textureLod(sunMap,at+vec2(-o,o*UP),lod).rgb+
    textureLod(sunMap,at+vec2(o,-o*UP),lod).rgb+textureLod(sunMap,at+vec2(-o,-o*UP),lod).rgb;
  l.rgb=e*.25;l.rgb*=l.rgb;
  // Its rough face also spreads light widely round each beam, which lays a soft glow of the same colors over the floor.
  vec3 g=vec3(0.);float free=0.,w=.09+s*.0016,lod2=lod+3.;
  for(int i=0;i<5;i++){
    vec2 a=at+(i<4?vec2(i<2?-w:w,i==0||i==2?-w*UP:w*UP):vec2(0.));
    vec4 h=textureLod(sunMap,a,lod2);g+=h.rgb*h.rgb;free+=clamp((h.a*${glslNumber(far)}*1.25-s)/6.+.5,0.,1.);
  }
  float lit=clamp((l.a*${glslNumber(far)}+.55-s)/.35,0.,1.);
  l.rgb=l.rgb*lit*SHARP+g*free*.04*WIDELY;
  return max(vec3(0.),mix(vec3(dot(l.rgb,vec3(.3,.5,.2))),l.rgb,1.35))*c*smoothstep(-.85,-.1,n.y);
}
`
    .replace('SHARP', '.55')
    .replace('WIDELY', '1.6')
    .replace('DOTS', glslNumber(wide / (z[1] - z[0])))
    .replace('WIDE', String(wide))
    .replaceAll('UP', glslNumber(wide / tall));
};

export const mirrorShader = (nativityGlow: string, passionGlow: string, whiteGlow: string) => `
uniform sampler2D wallsMap;
// 1 between a and b, with soft edges.
float span(float v,float a,float b,float soft){return smoothstep(a-soft,a+soft,v)*smoothstep(b+soft,b-soft,v);}
vec3 mirrored(vec3 p,vec3 d,float rough){
  float side=d.x>0.?1.:-1.,wall=abs(d.x)>1e-4?(side*22.4-p.x)/d.x:1e3;
  // The ends of the transept stand farther out than the walls of the aisles.
  if(abs(p.z+d.z*wall)<7.4)wall=(side*31.6-p.x)/d.x;
  float end=d.z>0.?(52.-p.z)/max(d.z,1e-4):(-33.-p.z)/min(d.z,-1e-4),top=(34.-p.y)/max(d.y,1e-4),
    t=max(0.,min(wall,min(end,top)));
  vec3 q=p+d*t,c=roomLight(q-d*2.,-d)*vec3(.52,.49,.45),done=vec3(0.);
  if(t==wall&&q.y<${glslNumber(y[1])}){
    vec2 at=vec2((q.z-(${glslNumber(z[0])}))/${glslNumber(z[1] - z[0])},(${glslNumber(y[1])}-q.y)/${glslNumber(y[1] - y[0])});
    if(at.x>0.&&at.x<1.){
      float blur=log2(max(1.,rough*t*${glslNumber(wide / (z[1] - z[0]))}));
      vec3 g=textureLod(wallsMap,vec2(at.x,(clamp(at.y,.01,.99)+(side>0.?0.:1.))/${glslNumber(WALL_PICTURES)}),blur).rgb;
      c+=g*g*(side>0.?${nativityGlow}:${passionGlow});
    }
  }
  // Daylight in the upper panes of the transept doors.
  if(t==wall&&abs(q.z)<7.4&&q.y<12.){
    // A floor that is not quite even draws the bright panes out toward the visitor and lays a wide bluish shine round them.
    float w=.1+rough*t*.25,h=.5+rough*t*.8,a=abs(q.z);
    float shine;
    if(side>0.)shine=span(a,.3,3.,w)*span(q.y,3.,6.5,h);
    else{
      // Behind the Passion doors the light comes from the far end of the porch: a window, and the open way under it.
      vec3 o=p+d*((-41.1-p.x)/d.x);
      shine=span(a,.83,3.62,w)*(span(abs(o.z),.62,3.47,w)*span(o.y,5.4,6.7,h*.7)+.75*span(abs(o.z),.96,3.15,w)*smoothstep(2.8+h*.7,2.8-h*.7,o.y));
    }
    c+=vec3(.7,.88,1.4)*${whiteGlow}*(shine+.16*exp(-.05*a*a-.04*(q.y-5.)*(q.y-5.)));
  }
  float far2=d.z<-1e-3?(${glslNumber(apse[1])}-p.z)/d.z:-1.;
  if(far2>0.&&p.z>-16.){
    vec3 g=p+d*far2;
    vec2 at=vec2(g.x/${glslNumber(apse[0] * 2)}+.5,(${glslNumber(y[1])}-g.y)/${glslNumber(y[1] - y[0])});
    if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.){
      float blur=log2(max(1.,rough*far2*.3*${glslNumber(wide / apse[0] / 2)}));
      vec3 e=textureLod(wallsMap,vec2(at.x,(clamp(at.y,.01,.99)+2.)/${glslNumber(WALL_PICTURES)}),blur).rgb;
      c+=e*e*3.4*${whiteGlow};
    }
  }
  // The windows in the walls between transept and aisles, on both sides of the nave.
  float far3=d.z>1e-3?(${glslNumber(transept[1])}-p.z)/d.z:-1.;
  if(far3>0.&&p.z<6.){
    vec3 g=p+d*far3;
    vec2 at=vec2(g.x/${glslNumber(transept[0] * 2)}+.5,(${glslNumber(y[1])}-g.y)/${glslNumber(y[1] - y[0])});
    if(abs(g.x)>15.&&at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.){
      float blur=log2(max(1.,rough*far3*.3*${glslNumber(wide / transept[0] / 2)}));
      vec3 e=textureLod(wallsMap,vec2(at.x,(clamp(at.y,.01,.99)+3.)/${glslNumber(WALL_PICTURES)}),blur).rgb;
      c+=e*e*8.*${whiteGlow};
    }
  }
  // The tall bay windows over the Glory doors: clear panes between dark bars, 0.825 m high and four across.
  float far1=d.z>1e-3?(54.6-p.z)/d.z:-1.;
  if(far1>0.){
    vec3 g=p+d*far1;
    float w=.02+rough*far1*.16,shine=smoothstep(2.75+w,2.75-w,abs(g.x))*(
      smoothstep(8.3-w,8.3+w,g.y)*smoothstep(13.4+w,13.4-w,g.y)+
      smoothstep(18.8-w,18.8+w,g.y)*smoothstep(27.4+w,27.4-w,g.y)+smoothstep(30.3-w,30.3+w,g.y)*smoothstep(42.+w,42.-w,g.y));
    vec2 bar=min(fract(g.xy/vec2(1.16,.825)+vec2(.0,.3)),1.-fract(g.xy/vec2(1.16,.825)+vec2(.0,.3)))*vec2(1.16,.825);
    shine*=1.-.55*smoothstep(.05+w,.05-w,min(bar.x,bar.y))*min(1.,.1/w);
    c=mix(c,vec3(1.5,1.6,1.6)*${whiteGlow},shine);
  }
  // The columns stand on a grid, so each row that the ray crosses has only one that it can meet.
  float through=1.,flat1=max(length(d.xz),1e-4);
  vec4 rows=(vec4(-15.,-7.5,7.5,15.)-p.x)/(abs(d.x)>1e-4?d.x:1e-4),hit=vec4(0.);
  for(int i=0;i<4;i++){
    float s=side>0.?rows[i]:rows[3-i];
    if(s<=.02||s>=t)continue;
    bool outer=side>0.?(i==0||i==3):(i==0||i==3);
    float at=p.z+d.z*s,stand=floor(at/7.5+.5)*7.5;
    if(stand>46.||stand<(outer?-8.:-16.)||abs(stand)<1.)continue;
    float r=outer?(stand>8.?.553:.94):(abs(stand)<8.?1.147:abs(stand)<16.?.94:.795),w=.04+rough*s,
      cover=smoothstep(r+w,r-w,abs(at-stand)*abs(d.x)/flat1)*min(1.,r*1.4/w)*step(p.y+d.y*s,outer&&stand>8.?13.:16.);
    hit+=vec4(p+d*max(0.,s-r),1.)*through*cover;
    through*=1.-cover;
  }
  if(hit.w>.01)done=roomLight(hit.xyz/hit.w-d*.5,-d)*vec3(.4,.37,.35)*(1.-through);
  return done+c*through;
}
`;
