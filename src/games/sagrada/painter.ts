// 材質の見た目(Look)から、光の計算を差し込んだ MeshBasicMaterial を作る。

import type { Texture } from 'three';
import {
  Data3DTexture,
  DataUtils,
  DoubleSide,
  FrontSide,
  HalfFloatType,
  LinearFilter,
  MeshBasicMaterial,
  ShaderChunk,
  Vector2
} from 'three';
import {
  LIGHT_GRID,
  LIGHT_IMAGE_HEIGHT,
  LIGHT_IMAGE_WIDTH,
  LIGHT_RANGES,
  LIGHT_SOURCES,
  lightPixel
} from './lightGrid';
import { loadImage } from './loadImage';
import type { Look } from './materials';
import { LIGHT_LEAN_URL, LIGHT_URL, loadPictures, pictureTexture } from './pictures';
import { glslNumber, loadSunMap, mirrorShader, sunShader, sunTexture, wallsTexture } from './sunlight';
import type { Lighting, Literal, Vec3 } from './types';

const glslVec = (values: Vec3) => `vec3(${values.map(glslNumber).join(',')})`;

const NOISE_SHADER = `
float hash1(vec2 q){vec3 h=fract(vec3(q.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
float hash2(vec3 q){q=fract(q*.1031);q+=dot(q,q.zyx+31.32);return fract((q.x+q.y)*q.z);}
float noise1(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  return mix(mix(hash1(i),hash1(i+vec2(1.,0.)),f.x),mix(hash1(i+vec2(0.,1.)),hash1(i+1.),f.x),f.y);}
float noise3(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash2(i),hash2(i+vec3(1.,0.,0.)),f.x),mix(hash2(i+vec3(0.,1.,0.)),hash2(i+vec3(1.,1.,0.)),f.x),f.y),
    mix(mix(hash2(i+vec3(0.,0.,1.)),hash2(i+vec3(1.,0.,1.)),f.x),mix(hash2(i+vec3(0.,1.,1.)),hash2(i+1.),f.x),f.y),f.z);}
float cloud(vec2 q){return noise1(q)*.5+noise1(q*2.03+7.1)*.27+noise1(q*4.1+3.3)*.15+noise1(q*8.3+1.7)*.08;}
float cloud3(vec3 q){return noise3(q)*.55+noise3(q*2.07+7.1)*.3+noise3(q*4.3+3.3)*.15;}
float thin(float d,float w,float px){return clamp((w-d)/max(px,1e-5)+.5,0.,1.)*min(1.,2.*w/max(px,1e-5));}
`;

const [GRID_X, GRID_Y, GRID_Z] = LIGHT_GRID.n;

const GRID_CELLS = GRID_X * GRID_Y * GRID_Z;

// 光源ごとの格子。読み込めなかったときは null のままで、簡単な光に切り替わる
let lightField: Float32Array[] | null = null;

export const prepare = async () => {
  await Promise.all([loadSunMap(), loadPictures()]);
  if (!lightField) {
    try {
      const [brightness, lean] = await Promise.all([loadImage(LIGHT_URL), loadImage(LIGHT_LEAN_URL)]);
      if (
        brightness.width !== LIGHT_IMAGE_WIDTH ||
        brightness.height + lean.height !== LIGHT_IMAGE_HEIGHT ||
        LIGHT_RANGES.white < 1e-4
      )
        return;
      const canvas = document.createElement('canvas');
      canvas.width = LIGHT_IMAGE_WIDTH;
      canvas.height = LIGHT_IMAGE_HEIGHT;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.drawImage(brightness, 0, 0);
      context.drawImage(lean, 0, brightness.height);
      const data = context.getImageData(0, 0, LIGHT_IMAGE_WIDTH, LIGHT_IMAGE_HEIGHT).data;
      lightField = LIGHT_SOURCES.map((source, index) => {
        const cells = new Float32Array(GRID_CELLS * 12);
        const range = LIGHT_RANGES[source];
        for (let z = 0, cell = 0; z < GRID_Z; z++) {
          for (let y = 0; y < GRID_Y; y++) {
            for (let x = 0; x < GRID_X; x++, cell += 12) {
              // 0 が明るさ、1〜3 が光の来る向き
              const offsets = [0, 1, 2, 3].map((part) => lightPixel(index, part, x, y, z) * 4);
              for (let channel = 0; channel < 3; channel++) {
                const value = (data[offsets[0] + channel] / 255) ** 2 * range;
                cells[cell + channel * 4] = value;
                for (let part = 1; part < 4; part++) {
                  cells[cell + channel * 4 + part] = value * (data[offsets[part] + channel] / 127.5 - 1);
                }
              }
            }
          }
        }
        return cells;
      });
    } catch {
      lightField = null;
    }
  }
};

const LIGHT_COLORS = {
  daylight: {
    nativity: [42, 46.5, 49],
    passion: [34, 34, 37],
    white: [16, 17.5, 20.5],
    lamps: [9.5, 9.1, 8.2],
    sunDay: [19.5, 21, 13],
    sunGolden: [0, 0, 0],
    glass: [
      [1.9, 1.9, 1.9],
      [1.5, 1.25, 0.7],
      [1, 1, 1]
    ],
    street: [
      [1.08, 1.08, 1.08],
      [1.08, 1.08, 1.08]
    ],
    porch: [
      [1.08, 1.08, 1.08],
      [1.08, 1.08, 1.08]
    ],
    sun: [19, 19, 19],
    all: 1.12
  },
  golden: {
    nativity: [13, 14, 17],
    passion: [42, 36, 28],
    white: [12.5, 11, 9.5],
    lamps: [11, 9.6, 7.6],
    sunDay: [0, 0, 0],
    sunGolden: [24, 18, 12],
    glass: [
      [0.5, 0.52, 0.62],
      [1.6, 1.3, 1],
      [0.85, 0.72, 0.6]
    ],
    street: [
      [0.285, 0.3, 0.355],
      [1.15, 0.93, 0.68]
    ],
    porch: [
      [0.285, 0.3, 0.355],
      [1.05, 0.86, 0.66]
    ],
    sun: [13, 10, 6.5],
    all: 1.1
  },
  evening: {
    nativity: [0.6, 0.75, 1.5],
    passion: [0.9, 0.75, 1.3],
    white: [0.6, 0.9, 1.7],
    lamps: [45, 40, 31],
    sunDay: [0, 0, 0],
    sunGolden: [0, 0, 0],
    glass: [
      [0.06, 0.07, 0.12],
      [0.07, 0.065, 0.11],
      [0.05, 0.06, 0.1]
    ],
    street: [
      [0.034, 0.04, 0.07],
      [0.04, 0.043, 0.07]
    ],
    porch: [
      [0.2, 0.155, 0.1],
      [0.3, 0.23, 0.14]
    ],
    sun: [0, 0, 0],
    all: 1.1
  }
} satisfies Literal;

const COLOR_BLEND = { nativity: 0.55, passion: 0.66, white: 0.6, lamps: 0, sunDay: 0.15, sunGolden: 0.15 };

const lightTextures = (lighting: Lighting) => {
  const toHalfFloat = DataUtils.toHalfFloat;
  const colors = LIGHT_COLORS[lighting];
  return [0, 1, 2]
    .map((channel) => {
      const data = new Uint16Array(GRID_CELLS * 4);
      if (lightField) {
        for (let i = 0; i < GRID_CELLS; i++) {
          for (let part = 0; part < 4; part++) {
            let sum = 0;
            for (let k = 0; k < LIGHT_SOURCES.length; k++) {
              const source = lightField[k];
              const at = i * 12 + part;
              const cell = i * 12;
              const brightness =
                (source[cell] + source[cell + 4] + source[cell + 8]) * colors[LIGHT_SOURCES[k]][1] * 0.33;
              const blend = COLOR_BLEND[LIGHT_SOURCES[k]] * (k < 2 ? 1 - 0.5 * (brightness / (brightness + 0.35)) : 1);
              sum +=
                (source[at + channel * 4] * (1 - blend) +
                  ((source[at] + source[at + 4] + source[at + 8]) * blend) / 3) *
                colors[LIGHT_SOURCES[k]][channel];
            }
            data[i * 4 + part] = toHalfFloat(sum);
          }
        }
      }
      return data;
    })
    .map((data) => {
      const texture = new Data3DTexture(data, GRID_X, GRID_Y, GRID_Z);
      texture.type = HalfFloatType;
      texture.minFilter = texture.magFilter = LinearFilter;
      texture.needsUpdate = true;
      return texture;
    });
};

// 頂点の色を、画素のうち実際に面が占める所で読む。面の外まで延長した色が縁ににじむのを防ぐ
const withCentroidColor = (source: string, chunk: 'color_pars_vertex' | 'color_pars_fragment') =>
  source.replace(`#include <${chunk}>`, ShaderChunk[chunk].replaceAll('varying vec', 'centroid varying vec'));

const LIGHT_FIELD_SHADER = `
precision highp sampler3D;
uniform sampler3D lightR,lightG,lightB;
/** Light that a face along n receives, from brightness and mean direction, after Geomerics' formula for soft light. */
float share(vec4 l,vec3 n){
  float r=min(1.,length(l.yzw)/max(l.x,1e-5)),q=.5+.5*dot(n,l.yzw)/max(length(l.yzw),1e-5),p=1.+2.*r,a=(1.-r)/(1.+r);
  // The formula leaves a third of the light on a face that looks away from a wall of glass, where there is very little.
  return l.x*(a+(1.-a)*(p+1.)*pow(max(q,0.),p))*mix(1.,.3+.7*smoothstep(-.12,.5,q),min(1.,r*1.8));
}
vec3 roomLight(vec3 p,vec3 n){
  vec3 q=(p-${glslVec(LIGHT_GRID.from)})/${glslVec(LIGHT_GRID.step)}/${glslVec(LIGHT_GRID.n)}+.5/${glslVec(LIGHT_GRID.n)};
  vec4 r=texture(lightR,q),g=texture(lightG,q),b=texture(lightB,q);
  // The colors come mostly from the same side, or stone that faces away from green glass would turn purple.
  vec3 way=(r.yzw+g.yzw+b.yzw)/max(r.x+g.x+b.x,1e-5);
  r.yzw=mix(r.yzw,way*r.x,.7);g.yzw=mix(g.yzw,way*g.x,.7);b.yzw=mix(b.yzw,way*b.x,.7);
  vec3 l=vec3(share(r,n),share(g,n),share(b,n));
  // The eye takes in both the high vaults beside the clear windows and the dark aisles. So the very bright places are held back.
  float bright=dot(l,vec3(.3,.5,.2));
  // A window wall faces away from its own glass: what reaches it has crossed the room, and has lost most of its color.
  float strength=length(way),turned=smoothstep(.45,-.45,dot(n,way)/max(strength,1e-4))*min(1.,strength*2.);
  l=mix(l,bright*vec3(1.08,1.,.86),.72*turned);
  return l/(1.+.55*max(0.,bright-.75));
}
`;

const PLAIN_LIGHT_SHADER = `
vec3 roomLight(vec3 p,vec3 n){
  float side=clamp(p.x/22.,-1.,1.),bays=smoothstep(8.,18.,p.z);
  vec3 cool=mix(vec3(.75,.95,.45),vec3(.28,.6,1.1),smoothstep(18.,44.,p.z)),warm=mix(vec3(1.05,.75,.25),vec3(1.1,.4,.16),smoothstep(18.,44.,p.z));
  float low=smoothstep(27.,14.,p.y);
  vec3 top=vec3(1.,.96,.9)*(.55+.45*n.y)*.52,floor1=vec3(1.,.93,.82)*(.5-.5*n.y)*.42;
  vec3 a=cool*max(0.,.35+.65*n.x)*(.12+.5*pow(.5+.5*side,2.)),b=warm*max(0.,.35-.65*n.x)*(.12+.5*pow(.5-.5*side,2.));
  vec3 even=vec3(.86,.9,1.)*(.18+.1*abs(n.z));
  return (top+floor1+even+(a+b)*bays*low)*LEVEL;
}
`;

export const createPainter = (lighting: Lighting, high: boolean) => {
  const colors = LIGHT_COLORS[lighting];
  // どの材質でも同じ uniform
  const shared: Record<string, { value: Texture }> = {};
  if (lightField) {
    lightTextures(lighting).forEach((value, index) => {
      shared[`light${'RGB'[index]}`] = { value };
    });
  }
  const plainLevel = { daylight: 1, golden: 0.9, evening: 0.42 };
  const roomLight = lightField
    ? LIGHT_FIELD_SHADER
    : PLAIN_LIGHT_SHADER.replace('LEVEL', glslNumber(plainLevel[lighting]));
  const sun = lightField && sunTexture(lighting);
  const walls = lightField && high && wallsTexture();
  if (sun) shared.sunMap = { value: sun };
  if (walls) shared.wallsMap = { value: walls };
  const lightShader =
    (sun ? sunShader(lighting) : '') +
    (walls
      ? `#define MIRRORS
${mirrorShader(glslVec(colors.glass[0]), glslVec(colors.glass[1]), glslVec(colors.glass[2]))}`
      : '');
  const art: Record<string, { value: Texture }> = {};
  let alive = 0;
  const materialShader = (look: Look) => {
    const polished = (look.rough ?? 0.8) < 0.7;
    const mirrors = (look.rough ?? 0.8) <= 0.35 && !look.metal;
    const shading = look.glow
      ? `outgoingLight=diffuseColor.rgb*${glslNumber(look.glow)}${look.pane ? `*(abs(p.x)<11.||p.z<-14.9&&abs(p.x)<33.?${glslVec(colors.glass[2])}:p.x>0.?${glslVec(colors.glass[0])}:${glslVec(colors.glass[1])})` : look.street ? `*(abs(p.x)>41.5?p.x>0.?${glslVec(colors.street[0])}:${glslVec(colors.street[1])}:p.x>0.?${glslVec(colors.porch[0])}:${glslVec(colors.porch[1])})` : ''}+extra;`
      : `vec3 light=roomLight(p+face*.55,n)*open*${glslNumber(colors.all)}${sun ? `+sunny(p,n)*${glslVec(colors.sun)}` : ''};
        ${
          polished || look.metal
            ? `vec3 way1=reflect(-eye,n),back1=${walls && mirrors ? `mirrored(p,way1,rough*.3)*${glslNumber(colors.all)}` : `roomLight(p+face*.55,way1)*${glslNumber(colors.all * 0.45)}`};
        float glance=(shine+(1.-shine)*pow(1.-max(0.,dot(n,eye)),5.)*(1.-rough)*(1.-rough*.5))*open;`
            : ''
        }
        ${look.metal ? 'outgoingLight=diffuseColor.rgb*mix(back1*2.,light,rough*.7)+extra;' : 'outgoingLight=diffuseColor.rgb*light+extra;'}
        ${polished && !look.metal ? 'outgoingLight+=back1*glance;' : ''}`;
    const numbered = (code: string) =>
      (look.pictures ?? []).reduce((text, name, index) => text.replaceAll(`${name}Map`, `art${index}`), code);
    return {
      pars: numbered(
        (look.pictures ?? [])
          .map(
            (name) => `uniform sampler2D ${name}Map;
`
          )
          .join('') + (look.pars ?? '')
      ),
      main: numbered(`{
            vec3 p=roomAt,face=normalize(roomN)*(gl_FrontFacing?1.:-1.),n=face,eye=normalize(cameraPosition-p),extra=vec3(0.);
            vec2 at=faceAt;
            float px=length(fwidth(p))*.7,rough=finish.x,shine=finish.y,open=1.;
            ${look.main ?? ''}
            ${shading}
          }
          // One broken value would spread over the whole picture with the glow around bright things.
          if(!(dot(outgoingLight,vec3(1.))<1e3))outgoingLight=vec3(.1);`)
    };
  };
  const paint = (look: Look) => {
    const material = new MeshBasicMaterial({
      color: look.color,
      map: look.map ?? null,
      vertexColors: !!look.tinted,
      transparent: (look.clear ?? 1) < 1,
      opacity: look.clear ?? 1,
      depthWrite: (look.clear ?? 1) === 1,
      alphaTest: look.cut ? 0.5 : 0,
      side: look.both ? DoubleSide : FrontSide
    });
    material.name = look.key;
    alive++;
    material.addEventListener('dispose', () => {
      if (!--alive) {
        for (const uniform of [...Object.values(shared), ...Object.values(art)]) {
          uniform.value.dispose();
        }
      }
    });
    const names = look.pictures ?? [];
    const { pars, main } = materialShader(look);
    material.customProgramCacheKey = () => `sagrada-${lighting}-${high}-${!!lightField}${pars}${main}`;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared);
      shader.uniforms.finish = { value: new Vector2(look.rough ?? 0.8, look.shine ?? 0.04) };
      names.forEach((name, index) => {
        art[name] ??= { value: pictureTexture(name, high) };
        shader.uniforms[`art${index}`] = art[name];
      });
      shader.vertexShader =
        `varying vec3 roomAt,roomN;varying vec2 faceAt;
` +
        withCentroidColor(shader.vertexShader, 'color_pars_vertex').replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          #ifdef USE_INSTANCING
            mat4 placed=modelMatrix*instanceMatrix;
          #else
            mat4 placed=modelMatrix;
          #endif
          roomAt=(placed*vec4(transformed,1.)).xyz;
          // Right also where a place stretches or mirrors the shape.
          mat3 way0=mat3(placed);roomN=normal/vec3(dot(way0[0],way0[0]),dot(way0[1],way0[1]),dot(way0[2],way0[2]));roomN=way0*roomN;
          faceAt=uv;`
        );
      shader.fragmentShader =
        `varying vec3 roomAt,roomN;varying vec2 faceAt;uniform vec2 finish;
` +
        NOISE_SHADER +
        roomLight +
        lightShader +
        pars +
        `
` +
        withCentroidColor(shader.fragmentShader, 'color_pars_fragment').replace(
          '#include <opaque_fragment>',
          main +
            `
#include <opaque_fragment>`
        );
    };
    return material;
  };
  return { paint };
};
