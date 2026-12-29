import { Color, type Matrix4, ShaderMaterial, type Texture, Vector3, Vector4 } from 'three';
import type { Grid } from './grid';
import { FOG_COLOR, FOG_DENSITY, fogChunk } from './materials';
import { hushChunk, type Show } from './show';
import { swirlChunk } from './swirl';

/** ガラスと金属に映す、まわりの景色 */
export type Surroundings = {
  env: { value: Texture | null };
  probe: { value: Vector3 };
  /** 映り込みの位置を合わせるための、景色までの箱 */
  boxMin: { value: Vector3 };
  boxMax: { value: Vector3 };
};

/** 磨いた床に映す、上下を反転した景色 */
export type FloorMirror = {
  sharp: { value: Texture | null };
  wide: { value: Texture | null };
  matrix: { value: Matrix4 };
};

const AMBIENT: readonly [number, number, number] = [0.05, 0.062, 0.115];

export const createSurroundings = (): Surroundings => ({
  env: { value: null },
  probe: { value: new Vector3() },
  boxMin: { value: new Vector3(-1, -1, -1) },
  boxMax: { value: new Vector3(1, 1, 1) }
});

const createVertexShader = (move = '') => /* glsl */ `
  uniform float time;
  attribute vec3 tone;
  attribute vec4 extra;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vTone;
  varying vec4 vExtra;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    ${move}
    vWorld = world.xyz;
    vNormal = normal;
    vTone = tone;
    vExtra = extra;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const driftChunk = /* glsl */ `
    if (extra.x > 11.5) {
      // ランタンは、それぞれの調子でゆっくり漂う
      world.y += sin(time * 0.24 + extra.y * 6.28) * 1.3;
      world.x += sin(time * 0.13 + extra.y * 40.0) * 0.9;
    }
`;

const varyingChunk = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vTone;
  varying vec4 vExtra;
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
`;

/** 0に近い向きで割っても、符号が変わったり無限大になったりしないようにする */
const safeChunk = /* glsl */ `
  float awayFromZero(float value) {
    return value < 0.0 ? min(value, -0.0001) : max(value, 0.0001);
  }
`;

const lightChunk = /* glsl */ `
  uniform sampler2D lightMap;
  uniform vec4 area;
  uniform vec3 ambient;
  ${hushChunk}
  ${swirlChunk}
  vec4 lightAt(vec2 spot) {
    vec4 light = texture2D(lightMap, (spot - area.xy) / area.zw);
    return vec4(light.rgb * hushAt(spot) * swirlAt(vec3(spot.x, 0.0, spot.y)), light.a);
  }
  float brightness(vec2 spot) {
    return dot(lightAt(spot).rgb, vec3(0.3, 0.5, 0.2));
  }
  // 明るさの傾きから光の来る向きを推し量り、凹凸に陰影を付ける
  vec3 gather(vec3 world, vec3 n) {
    vec2 spot = world.xz + n.xz * 0.7;
    vec4 light = lightAt(spot);
    float here = dot(light.rgb, vec3(0.3, 0.5, 0.2)) + 0.02;
    vec2 slope = vec2(
      brightness(spot + vec2(1.2, 0.0)) - brightness(spot - vec2(1.2, 0.0)),
      brightness(spot + vec2(0.0, 1.2)) - brightness(spot - vec2(0.0, 1.2))
    ) / here;
    vec3 toLight = normalize(vec3(slope.x * 2.0, clamp((light.a - world.y) * 0.2, -0.9, 0.9) + 0.15, slope.y * 2.0));
    float facing = 0.42 + 0.58 * clamp(dot(n, toLight) * 0.7 + 0.3, 0.0, 1.0);
    float vertical = (world.y - light.a) / 8.0;
    return ambient * (0.75 + 0.25 * n.y) + light.rgb * facing / (1.0 + vertical * vertical * 2.0);
  }
`;

const reflectionChunk = /* glsl */ `
  ${safeChunk}
  uniform samplerCube env;
  uniform vec3 probe;
  uniform vec3 boxMin;
  uniform vec3 boxMax;
  vec3 surroundings(vec3 world, vec3 ray, float blur) {
    vec3 from = clamp(world, boxMin + 0.05, boxMax - 0.05);
    vec3 safe = vec3(awayFromZero(ray.x), awayFromZero(ray.y), awayFromZero(ray.z));
    vec3 far = max((boxMax - from) / safe, (boxMin - from) / safe);
    float reach = min(far.x, min(far.y, far.z));
    return textureLod(env, from + ray * reach - probe, blur).rgb;
  }
`;

const lightUniforms = (grid: Grid, light: Texture, show: Show) => ({
  hush: show.uniforms.hush,
  hushArea: show.uniforms.hushArea,
  swirl: show.uniforms.swirl,
  lightMap: { value: light },
  area: { value: new Vector4(grid.minX, grid.minZ, grid.width, grid.depth) },
  ambient: { value: new Color(...AMBIENT) },
  fogTint: { value: FOG_COLOR },
  fogDensity: { value: FOG_DENSITY }
});

/** 石・木の皮・金属などの材質 */
export const createSurfaceMaterial = (
  grid: Grid,
  light: Texture,
  around: Surroundings,
  show: Show,
  time: { value: number }
) =>
  new ShaderMaterial({
    uniforms: { ...lightUniforms(grid, light, show), ...around, time },
    vertexShader: createVertexShader(driftChunk),
    fragmentShader: /* glsl */ `
      ${varyingChunk}
      ${fogChunk}
      ${lightChunk}
      ${reflectionChunk}
      void main() {
        vec3 n = normalize(vNormal);
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        float pattern = floor(vExtra.x + 0.5);
        float gloss = vExtra.y;
        float metal = vExtra.z;
        if (pattern == 5.0 || pattern == 12.0) {
          // 紙のランタン。下の炎に近いほど明るい
          float flame = mix(1.0, 0.3, smoothstep(0.0, 1.0, vExtra.w));
          float rim = 0.65 + 0.35 * abs(dot(n, view));
          gl_FragColor = vec4(applyFog(vTone * flame * rim * hushAt(vWorld.xz) * swirlAt(vWorld), distanceToEye * 0.7), 1.0);
          return;
        }
        if (pattern == 10.0) {
          // モミの葉。枝の中の電球に照らされるので、場所ごとの光の色を葉の側で決める
          float needle = noise(vec2(dot(vWorld, vec3(31.0, 9.0, 27.0)), dot(vWorld, vec3(-19.0, 13.0, 33.0))));
          float patchy = noise(vWorld.xz * 0.9 + vWorld.y * vec2(0.7, -0.5));
          float cool = noise(vWorld.zx * 0.35 + vWorld.y * vec2(0.4, 0.3) + 20.0);
          vec3 glow = mix(vec3(1.0, 0.68, 0.36), vec3(0.55, 0.75, 1.0), smoothstep(0.55, 0.85, cool));
          float inner = vExtra.y;
          vec3 light = ambient * 1.6 + glow * hushAt(vWorld.xz) * (0.12 + 0.75 * patchy * patchy) * inner;
          float top = 0.6 + 0.4 * n.y;
          vec3 color = vTone * (0.45 + 0.9 * needle) * light * top;
          gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
          return;
        }
        if (pattern == 11.0) {
          // 冬枯れの混じる短い草と、踏み固められた砂利の小道
          vec2 spot = vWorld.xz;
          float near = 1.0 - smoothstep(5.0, 28.0, distanceToEye);
          float blade = noise(spot * vec2(46.0, 13.0) + noise(spot * 4.0) * 4.0);
          float patchy = noise(spot * 0.55) * 0.6 + noise(spot * 2.3) * 0.4;
          vec3 grass = mix(vTone, vec3(0.2, 0.17, 0.08), patchy * 0.55) * mix(1.0, 0.45 + blade * 1.1, near);
          float pebble = hash(floor(spot * 26.0));
          vec3 gravel = vec3(0.3, 0.26, 0.2) * (0.75 + 0.5 * mix(0.5, pebble, near));
          float path = smoothstep(0.35, 0.65, gloss + (noise(spot * 5.0) - 0.5) * 0.35);
          vec3 bump = vec3(blade - 0.5, 0.0, noise(spot * 30.0) - 0.5) * 0.5 * near;
          vec3 color = mix(grass, gravel, path) * gather(vWorld, normalize(n + bump));
          gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
          return;
        }
        vec3 side = abs(n.y) > 0.8 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(n.z, 0.0, -n.x));
        vec2 at = abs(n.y) > 0.8 ? vWorld.xz : vec2(dot(vWorld, side), vWorld.y);
        float detail = 1.0 - smoothstep(12.0, 50.0, distanceToEye);
        vec3 albedo = vTone;
        if (pattern == 1.0) {
          float ridge = noise(vec2(at.x * 38.0 + noise(at * 5.0) * 3.0, at.y * 7.0));
          albedo *= mix(1.0, 0.55 + ridge * 0.8, detail);
          n = normalize(n + side * (ridge - 0.5) * 0.8 * detail);
        } else if (pattern == 2.0) {
          vec2 size = vec2(1.2, 0.8);
          vec2 cell = floor(at / size);
          vec2 edge = min(fract(at / size), 1.0 - fract(at / size)) * size;
          float gap = min(edge.x, edge.y);
          float line = fwidth(at.x) + fwidth(at.y);
          float joint = (1.0 - smoothstep(0.006, 0.008 + line, gap)) * min(1.0, 0.02 / max(line, 0.001));
          float vein = noise(at * vec2(1.2, 9.0) + hash(cell) * 20.0);
          albedo *= (0.9 + hash(cell + 7.0) * 0.16) * (0.93 + vein * 0.14 * detail) * (1.0 - joint * 0.6);
        } else if (pattern == 3.0) {
          // 大小の穴で濃淡を付けた金属板。奥の明かりが穴から漏れる
          vec2 cell = floor(at / 0.16);
          vec2 inside = fract(at / 0.16) - 0.5;
          float wave = noise(cell * 0.11) * 0.6 + 0.4 * noise(cell * 0.05 + 9.0);
          float radius = 0.08 + 0.36 * smoothstep(0.25, 0.75, wave);
          float blur = fwidth(at.x) / 0.16 + 0.04;
          float hole = 1.0 - smoothstep(radius - blur, radius + blur, length(inside));
          hole = mix(hole, 3.14 * radius * radius, smoothstep(0.35, 0.9, blur));
          vec3 leak = vec3(0.3, 0.19, 0.09) * hole * smoothstep(0.0, 1.0, noise(cell * 0.03 + 3.0) + 0.2);
          vec3 light = gather(vWorld, n);
          vec3 shine = surroundings(vWorld, reflect(view, n), 4.5);
          vec3 plate = albedo * (light * 0.35 + shine * 0.9) * (1.0 - hole);
          gl_FragColor = vec4(applyFog(plate + leak, distanceToEye), 1.0);
          return;
        } else if (pattern == 6.0) {
          vec2 size = vec2(0.23, 0.078);
          vec2 laid = vec2(at.x / size.x + 0.5 * mod(floor(at.y / size.y), 2.0), at.y / size.y);
          vec2 cell = floor(laid);
          vec2 edge = min(fract(laid), 1.0 - fract(laid)) * size;
          float line = fwidth(at.x) + fwidth(at.y);
          float near = 1.0 - smoothstep(0.012, 0.05, line);
          float joint = (1.0 - smoothstep(0.004, 0.007 + line, min(edge.x, edge.y))) * near;
          float tone = mix(1.0, 0.68 + hash(cell) * 0.6, near) * (0.85 + 0.3 * noise(at * 0.7));
          albedo = mix(albedo * tone, vec3(0.3, 0.28, 0.26), joint * 0.7);
          n = normalize(n + side * (hash(cell + 3.0) - 0.5) * 0.25 * near);
        } else if (pattern == 7.0 || pattern == 8.0) {
          vec2 grain = pattern == 7.0 ? at : at.yx;
          float board = grain.x / 0.15;
          float gap = min(fract(board), 1.0 - fract(board)) * 0.15;
          float line = fwidth(grain.x);
          float joint = (1.0 - smoothstep(0.004, 0.008 + line, gap)) * min(1.0, 0.015 / max(line, 0.001));
          float fiber = noise(vec2(grain.x * 60.0, grain.y * 2.2) + hash(vec2(floor(board), 1.0)) * 30.0);
          albedo *= (0.8 + 0.35 * hash(vec2(floor(board), 4.0))) * (0.85 + 0.3 * fiber * detail) * (1.0 - joint * 0.7);
        } else if (pattern == 9.0) {
          vec2 cell = vec2(at.x / 0.27, vWorld.y / 0.1);
          float near = 1.0 - smoothstep(0.03, 0.14, fwidth(at.x));
          float round = sin(fract(cell.x) * 3.14159);
          albedo *= mix(0.85, (0.45 + 0.65 * round) * (0.85 + 0.3 * hash(floor(cell))), near);
          n = normalize(n + side * (fract(cell.x) - 0.5) * 1.2 * near);
        } else if (pattern == 4.0) {
          albedo *= 0.9 + 0.2 * noise(vec2(at.x * 90.0, at.y * 1.5)) * detail;
        } else {
          albedo *= 0.95 + 0.1 * noise(at * 6.0) * detail;
        }
        vec3 color = albedo * (1.0 - metal * 0.75) * gather(vWorld, n);
        if (gloss > 0.0) {
          float fresnel = pow(1.0 - clamp(-dot(view, n), 0.0, 1.0), 5.0);
          vec3 shine = surroundings(vWorld, reflect(view, n), mix(6.0, 1.0, gloss));
          color += shine * mix(vec3(0.04 + 0.5 * fresnel), albedo * (1.0 + fresnel), metal) * mix(0.6, 1.0, gloss);
        }
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `
  });

/** ガラスの材質。奥の部屋は形を作らず、視線をたどって描く */
export const createGlassMaterial = (around: Surroundings) =>
  new ShaderMaterial({
    uniforms: { ...around, fogTint: { value: FOG_COLOR }, fogDensity: { value: FOG_DENSITY } },
    vertexShader: createVertexShader(),
    fragmentShader: /* glsl */ `
      ${varyingChunk}
      ${fogChunk}
      ${reflectionChunk}
      float ellipse(vec2 p, vec2 center, vec2 size) {
        return length((p - center) / size) - 1.0;
      }
      // コートを着たマネキンの影絵
      float mannequin(vec2 p) {
        float body = ellipse(p, vec2(0.0, 1.62), vec2(0.095, 0.13));
        body = min(body, ellipse(p, vec2(0.0, 1.22), vec2(0.21, 0.27)));
        float skirt = 0.13 + (1.25 - p.y) * 0.16;
        if (p.y > 0.62 && p.y < 1.25) body = min(body, abs(p.x) / skirt - 1.0);
        if (p.y > 0.08 && p.y < 0.66) body = min(body, abs(abs(p.x) - 0.08) / 0.05 - 1.0);
        return body;
      }
      vec3 room(vec2 at, vec3 size, vec3 ray, float seed, float isShop, float glow) {
        vec3 warm = mix(vec3(1.0, 0.64, 0.34), vec3(1.0, 0.76, 0.52), hash(vec2(seed, 1.0)));
        ray = vec3(awayFromZero(ray.x), awayFromZero(ray.y), max(ray.z, 0.0001));
        float tx = ((ray.x > 0.0 ? size.x : 0.0) - at.x) / ray.x;
        float ty = ((ray.y > 0.0 ? size.y : 0.0) - at.y) / ray.y;
        float tz = size.z / ray.z;
        float t = min(tx, min(ty, tz));
        vec3 hit = vec3(at, 0.0) + ray * t;
        float deep = hit.z / size.z;
        vec3 paint = mix(vec3(0.85, 0.74, 0.66), vec3(0.5, 0.4, 0.36), hash(vec2(seed, 2.0)));
        vec3 color;
        if (t == tz) {
          color = paint * (0.55 + 0.5 * hit.y / size.y);
          if (isShop > 0.5) {
            // 奥の棚と、間接照明に照らされた商品
            float shelf = fract(hit.y / 0.62);
            float column = floor(hit.x / 0.34);
            float level = floor(hit.y / 0.62);
            float pick = hash(vec2(column + seed * 17.0, level));
            vec3 goods = mix(vec3(0.75, 0.62, 0.46), vec3(0.32, 0.17, 0.11), fract(pick * 7.0));
            float isGoods = step(0.35, pick) * step(shelf, 0.3 + pick * 0.35) * step(0.1, fract(hit.x / 0.34));
            color = mix(color, goods * 0.6, isGoods * step(hit.y, 2.6));
            color += warm * 0.7 * smoothstep(0.75, 1.0, shelf) * step(hit.y, 2.6);
          }
        } else if (t == ty && ray.y > 0.0) {
          vec2 grid = fract(hit.xz / vec2(1.1, 1.2)) - 0.5;
          color = paint * 0.42 + warm * 3.2 * (1.0 - smoothstep(0.05, 0.09, length(grid)));
        } else if (t == ty) {
          color = vec3(0.3, 0.21, 0.14) * (0.8 + 0.3 * hash(floor(hit.xz * vec2(1.4, 6.0))));
        } else {
          color = paint * (0.5 + 0.4 * hit.y / size.y);
        }
        color *= warm * (1.0 - 0.45 * deep);
        if (isShop > 0.5) {
          float near = 0.7 / ray.z;
          vec3 stand = vec3(at, 0.0) + ray * near;
          float slot = floor(stand.x / 1.15);
          float who = hash(vec2(slot + seed * 31.0, 5.0));
          bool isInside = near < t && stand.x > 0.1 && stand.x < size.x - 0.1 && stand.y > 0.0;
          if (isInside && who > 0.45) {
            vec2 local = vec2(stand.x - (slot + 0.5) * 1.15 - (who - 0.7) * 0.5, stand.y - 0.15);
            float soft = 0.04 + near * 0.004;
            float body = 1.0 - smoothstep(-soft, soft, mannequin(local));
            vec3 cloth = mix(vec3(0.62, 0.52, 0.4), vec3(0.12, 0.13, 0.17), step(0.72, who));
            cloth = mix(cloth, vec3(0.42, 0.1, 0.1), step(0.9, who));
            if (local.y > 1.47) cloth = vec3(0.5, 0.43, 0.37);
            // 上からの明かりと丸みの陰影で、平らな影絵に見えないようにする
            float round = 1.0 - 0.6 * smoothstep(0.0, 0.24, abs(local.x + 0.05));
            float shade = (0.35 + 0.75 * smoothstep(0.2, 1.6, local.y)) * round;
            color = mix(color, cloth * warm * shade, body);
          }
        }
        return color * glow;
      }
      void main() {
        vec3 n = normalize(vNormal);
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        vec3 right = vec3(n.z, 0.0, -n.x);
        vec3 size = vec3(vTone.xy, floor(vTone.z + 0.001));
        float glow = fract(vTone.z + 0.001);
        vec2 cell = floor(vExtra.xy);
        float seed = hash(cell + floor(vExtra.z + 0.5) * 3.7);
        // 上の階は、部屋ごとに明かりの付き方を変える
        float lit = vExtra.w > 0.5 ? 1.0 : (seed > 0.62 ? 1.0 : 0.12);
        vec3 ray = vec3(dot(view, right), view.y, max(-dot(view, n), 0.0));
        vec3 inside = room(fract(vExtra.xy) * size.xy, size, ray, seed, vExtra.w, glow * lit);

        // 板ガラスのわずかな歪みで、映った光を揺らす
        vec2 at = vec2(dot(vWorld, right), vWorld.y);
        vec2 warp = vec2(noise(at * 0.7) - 0.5, noise(at * 0.7 + 40.0) - 0.5) * 0.012;
        vec3 bent = normalize(n + right * warp.x + vec3(0.0, warp.y, 0.0));
        float fresnel = 0.1 + 0.9 * pow(1.0 - clamp(-dot(view, bent), 0.0, 1.0), 4.0);
        vec3 color = inside * (1.0 - fresnel) + surroundings(vWorld, reflect(view, bent), 0.6) * fresnel;
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `
  });

/** 磨いた石畳の材質。映った光は、縦ににじんで見える */
export const createFloorMaterial = (grid: Grid, light: Texture, mirror: FloorMirror, show: Show) =>
  new ShaderMaterial({
    uniforms: {
      ...lightUniforms(grid, light, show),
      mirrorSharp: mirror.sharp,
      mirrorWide: mirror.wide,
      mirrorMatrix: mirror.matrix
    },
    vertexShader: createVertexShader(),
    fragmentShader: /* glsl */ `
      uniform sampler2D mirrorSharp;
      uniform sampler2D mirrorWide;
      uniform mat4 mirrorMatrix;
      ${varyingChunk}
      ${fogChunk}
      ${lightChunk}
      void main() {
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        vec2 at = vWorld.xz;
        float paving = floor(vExtra.x + 0.5);
        if (paving == 3.0) {
          // 踏み固められた雪。くぼみに影が落ち、ところどころ氷の粒がきらめく
          float near = 1.0 - smoothstep(6.0, 30.0, distanceToEye);
          vec2 slope = vec2(noise(at * 1.3) - noise(at * 1.3 + vec2(0.3, 0.0)), noise(at * 1.3) - noise(at * 1.3 + vec2(0.0, 0.3)));
          slope += (vec2(noise(at * 11.0), noise(at * 11.0 + 30.0)) - 0.5) * 0.5 * near;
          vec3 snow = vec3(0.5, 0.55, 0.64) * (0.82 + 0.3 * noise(at * 0.5));
          vec3 color = snow * gather(vWorld, normalize(vec3(slope.x, 1.0, slope.y)));
          vec4 projected = mirrorMatrix * vec4(vWorld, 1.0);
          color += texture2D(mirrorWide, projected.xy / projected.w + slope * 0.03).rgb * 0.1;
          vec2 flake = floor(at * 60.0);
          float glint = step(0.994, hash(flake + floor(view.xz * 30.0))) * (1.0 - smoothstep(3.0, 12.0, distanceToEye));
          color += lightAt(at).rgb * glint * 1.6;
          gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
          return;
        }
        float isCobble = paving == 2.0 ? 1.0 : 0.0;
        float isFine = paving == 4.0 ? 1.0 : 0.0;
        float isSmall = paving == 1.0 ? 1.0 : isCobble;
        vec2 size = mix(vec2(1.2, 0.6), vec2(0.3, 0.3), isSmall);
        if (isCobble > 0.5) size = vec2(0.2, 0.16);
        if (isFine > 0.5) size = vec2(1.6, 1.6);
        float row = floor(at.y / size.y);
        vec2 shifted = vec2(at.x / size.x + 0.5 * mod(row, 2.0) * (1.0 - isFine), at.y / size.y);
        vec2 cell = floor(shifted);
        vec2 edge = min(fract(shifted), 1.0 - fract(shifted)) * size;
        vec2 line = fwidth(at);
        // 遠くの目地は、細かなちらつきになる前に薄める
        vec2 joints = (1.0 - smoothstep(vec2(0.003), vec2(0.005) + line, edge)) * min(vec2(1.0), 0.012 / max(line, 0.0005));
        float joint = max(joints.x, joints.y);
        float grainFade = 1.0 - smoothstep(4.0, 16.0, distanceToEye);
        float pick = hash(cell + 11.0);
        float cloud = noise(at * 0.45);

        vec3 stone = mix(vec3(0.13, 0.13, 0.135), vec3(0.24, 0.23, 0.225), pick * 0.6 + cloud * 0.4);
        stone *= 1.0 + (hash(floor(at * 170.0)) - 0.5) * 0.5 * grainFade;
        stone *= 1.0 - joint * 0.65;
        stone *= mix(1.0, 0.72, isFine);
        // 丸い石は、縁へ向かって暗く落ちる
        float cobbleFade = isCobble * (1.0 - smoothstep(0.02, 0.1, max(line.x, line.y)));
        vec2 bulge = (fract(shifted) - 0.5) * cobbleFade;
        stone *= 1.0 - 1.6 * dot(bulge, bulge);
        vec3 color = stone * gather(vWorld, normalize(vec3(bulge.x, 1.0, bulge.y)));

        // 石板ごとのごくわずかな傾きで、映る光が目地でずれる
        vec2 tilt = vec2(hash(cell + 3.0), hash(cell + 5.0)) - 0.5;
        tilt += (vec2(noise(at * 9.0), noise(at * 9.0 + 50.0)) - 0.5) * 0.7 * grainFade;
        tilt += bulge * 3.0;
        vec4 projected = mirrorMatrix * vec4(vWorld, 1.0);
        vec2 spot = projected.xy / projected.w + tilt * vec2(0.006, 0.02);
        float polish = mix(1.0 + 0.25 * isFine, 0.55, isSmall) * (0.72 + 0.28 * pick) * (0.8 + 0.3 * cloud);
        vec3 shine = texture2D(mirrorSharp, spot).rgb * 0.45 * polish + texture2D(mirrorWide, spot).rgb * 0.75;
        float grazing = 1.0 - clamp(-view.y, 0.0, 1.0);
        float fresnel = 0.07 + 0.6 * pow(grazing, 3.5);
        color += shine * fresnel * polish * (1.0 - joint * 0.7);
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `
  });
