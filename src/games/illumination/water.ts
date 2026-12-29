import { ShaderMaterial, type Texture, Vector4 } from 'three';
import type { Grid } from './grid';
import { FOG_COLOR, FOG_DENSITY, fogChunk } from './materials';
import type { FloorMirror } from './surfaces';

/** 川の水面。底に沈めた青い電球は形を作らず、屈折した視線をたどって描く */
export const createWaterMaterial = (grid: Grid, light: Texture, mirror: FloorMirror, time: { value: number }) =>
  new ShaderMaterial({
    uniforms: {
      lightMap: { value: light },
      area: { value: new Vector4(grid.minX, grid.minZ, grid.width, grid.depth) },
      mirrorSharp: mirror.sharp,
      mirrorWide: mirror.wide,
      mirrorMatrix: mirror.matrix,
      time,
      fogTint: { value: FOG_COLOR },
      fogDensity: { value: FOG_DENSITY }
    },
    vertexShader: /* glsl */ `
      attribute vec4 extra;
      varying vec3 vWorld;
      varying float vRough;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vRough = extra.x;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D lightMap;
      uniform vec4 area;
      uniform sampler2D mirrorSharp;
      uniform sampler2D mirrorWide;
      uniform mat4 mirrorMatrix;
      uniform float time;
      varying vec3 vWorld;
      varying float vRough;
      ${fogChunk}
      vec2 hash2(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.xx + q.yz) * q.zy);
      }
      // 値と、その傾き
      vec3 swell(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        vec2 du = 6.0 * f * (1.0 - f);
        float a = hash2(i).x;
        float b = hash2(i + vec2(1.0, 0.0)).x;
        float c = hash2(i + vec2(0.0, 1.0)).x;
        float d = hash2(i + 1.0).x;
        float k = a - b - c + d;
        return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * (vec2(b - a, c - a) + k * u.yx));
      }
      // 沈めた電球。芯の光と、水ににじむ光を分けて足す
      vec3 sunken(vec2 at, float size, float blur) {
        vec2 cell = floor(at / size);
        vec3 sum = vec3(0.0);
        for (int i = -1; i <= 1; i++) {
          for (int j = -1; j <= 1; j++) {
            vec2 here = cell + vec2(float(i), float(j));
            vec2 pick = hash2(here);
            vec2 other = hash2(here + 71.0);
            float away = length(at - (here + 0.5 + (pick - 0.5) * 0.8) * size);
            vec3 color = other.x < 0.68 ? vec3(0.02, 0.16, 1.0) : (other.x < 0.94 ? vec3(0.14, 0.5, 1.0) : vec3(1.0, 0.72, 0.36));
            float beat = 0.72 + 0.28 * sin(time * 0.9 + other.y * 6.28 + here.x * 0.2);
            float spread = 0.03 + blur;
            float core = exp(-away * away / (spread * spread)) * 0.0011 / (spread * spread);
            sum += color * beat * (core * 3.4 + 0.13 / (1.0 + away * away * 40.0));
          }
        }
        return sum;
      }
      void main() {
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        vec2 at = vWorld.xz;
        // 滝から離れる西へ、大小のさざ波が流れる
        vec2 drift = vec2(time * 0.45, 0.0);
        vec2 slope = swell((at + drift) * vec2(0.5, 0.8)).yz * 0.05;
        slope += swell((at + drift * 1.5 + vec2(0.0, time * 0.12)) * 1.7).yz * 0.045;
        slope += swell((at + drift * 2.0 - vec2(0.0, time * 0.2)) * 5.0).yz * 0.03 * (1.0 - smoothstep(12.0, 45.0, distanceToEye));
        slope *= 1.0 + vRough * 2.6;
        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
        float facing = clamp(-dot(view, n), 0.0, 1.0);

        vec3 ray = refract(view, n, 0.75);
        vec2 bed = at + ray.xz / max(-ray.y, 0.2) * 0.75;
        // 遠くや斜めでは1粒が画素より小さくなるので、にじませて明るさだけを残す
        float blur = clamp(length(fwidth(at)) * 0.55, 0.0, 0.4);
        vec3 lights = sunken(bed, 0.46, blur) + sunken(bed * 0.97 + 13.0, 0.62, blur + 0.035) * 0.7;
        vec3 shore = texture2D(lightMap, (at - area.xy) / area.zw).rgb;
        vec3 deep = vec3(0.002, 0.012, 0.045) + shore * vec3(0.01, 0.02, 0.035);
        vec3 color = (deep + lights) * (0.6 + 0.4 * facing);

        vec4 projected = mirrorMatrix * vec4(vWorld, 1.0);
        vec2 spot = projected.xy / projected.w + slope * vec2(0.22, 0.7) / (1.0 + distanceToEye * 0.04);
        vec3 shine = mix(texture2D(mirrorSharp, spot).rgb, texture2D(mirrorWide, spot).rgb, 0.35);
        float fresnel = 0.04 + 0.8 * pow(1.0 - facing, 4.5);
        color = color * (1.0 - fresnel * 0.6) + shine * fresnel * 1.15;
        // 滝つぼの近くは、泡立って白く光る
        float foam = swell((at + drift * 3.0) * 2.4).x * swell((at - drift) * 6.0).x;
        color += vec3(0.35, 0.6, 1.0) * smoothstep(0.28, 0.6, foam) * vRough * 0.55;
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `
  });
