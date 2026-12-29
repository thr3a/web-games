import {
  Color,
  CustomBlending,
  type DataTexture,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  Vector4
} from 'three';
import { THIN_DISTANCE, THIN_FLOOR } from './bulbs';
import type { Grid } from './grid';
import { hushChunk, performChunk, type Show } from './show';
import { swirlChunk } from './swirl';

export const FOG_COLOR = new Color(0x091128);
/** 電球が届かない所の、夜の青い明るさ */
const AMBIENT: readonly [number, number, number] = [0.095, 0.105, 0.175];
export const FOG_DENSITY = 0.0036;
/** 電球の見かけの大きさの下限（ラジアン） */
const MIN_ANGLE = 0.0019;

export const fogChunk = /* glsl */ `
  uniform vec3 fogTint;
  uniform float fogDensity;
  vec3 applyFog(vec3 color, float distanceToEye) {
    float amount = 1.0 - exp(-pow(distanceToEye * fogDensity, 2.0));
    return mix(color, fogTint, amount);
  }
`;

/** 光の地図で照らされる箱の材質。noise はマイクラ風のざらつきの強さ */
export const createSolidMaterial = (grid: Grid, light: DataTexture, noise: number, show: Show) =>
  new ShaderMaterial({
    uniforms: {
      lightMap: { value: light },
      area: { value: new Vector4(grid.minX, grid.minZ, grid.width, grid.depth) },
      ambient: { value: new Color(...AMBIENT) },
      noiseAmount: { value: noise },
      hush: show.uniforms.hush,
      hushArea: show.uniforms.hushArea,
      swirl: show.uniforms.swirl,
      fogTint: { value: FOG_COLOR },
      fogDensity: { value: FOG_DENSITY }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vColor;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vColor = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D lightMap;
      uniform vec4 area;
      uniform vec3 ambient;
      uniform float noiseAmount;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vColor;
      ${fogChunk}
      ${hushChunk}
      ${swirlChunk}
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 n = normalize(vNormal);
        float eye = distance(cameraPosition, vWorld);
        // 壁の内側ではなく、壁の少し手前の明るさを拾う
        vec2 spot = vWorld.xz + n.xz * 0.7;
        vec4 light = texture2D(lightMap, (spot - area.xy) / area.zw);
        light.rgb *= hushAt(vWorld.xz) * swirlAt(vec3(vWorld.x, 0.0, vWorld.z));
        float vertical = (vWorld.y - light.a) / 8.0;
        float reach = 1.0 / (1.0 + vertical * vertical * 2.0);
        float shade = n.y > 0.5 ? 1.0 : (n.y < -0.5 ? 0.55 : (abs(n.x) > abs(n.z) ? 0.86 : 0.74));
        float grain = hash(floor((vWorld - n * 0.02) * 4.0) + 0.5) - 0.5;
        float grainFade = 1.0 - smoothstep(14.0, 45.0, eye);
        vec3 albedo = vColor * (1.0 + grain * noiseAmount * grainFade);
        vec3 color = albedo * shade * (ambient + light.rgb * reach);
        gl_FragColor = vec4(applyFog(color, eye), 1.0);
      }
    `
  });

/** 自分で光る箱の材質。遠くの電球が消えないよう、見かけの大きさに下限を付ける */
export const createGlowMaterial = () =>
  new ShaderMaterial({
    uniforms: {
      minAngle: { value: MIN_ANGLE },
      fogTint: { value: FOG_COLOR },
      fogDensity: { value: FOG_DENSITY * 0.7 }
    },
    vertexShader: /* glsl */ `
      uniform float minAngle;
      varying vec3 vWorld;
      varying vec3 vColor;
      void main() {
        vec4 center = modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        float size = max(length(instanceMatrix[0].xyz), max(length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)));
        float grow = max(1.0, distance(cameraPosition, center.xyz) * minAngle / size);
        world.xyz = center.xyz + (world.xyz - center.xyz) * grow;
        vWorld = world.xyz;
        vColor = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vColor;
      ${fogChunk}
      void main() {
        gl_FragColor = vec4(applyFog(vColor, distance(cameraPosition, vWorld)), 1.0);
      }
    `
  });

/** 電球の材質。光の芯のまわりに、にじみを重ねて描く */
export const createBulbMaterial = (show: Show) =>
  new ShaderMaterial({
    // 芯は後ろを隠し、にじみは後ろに足し合わせる
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    transparent: true,
    depthWrite: false,
    uniforms: {
      minAngle: { value: MIN_ANGLE },
      time: { value: 0 },
      gain: { value: 1 },
      show: show.uniforms.show,
      swirl: show.uniforms.swirl,
      fogTint: { value: FOG_COLOR },
      fogDensity: { value: FOG_DENSITY * 0.7 }
    },
    vertexShader: /* glsl */ `
      uniform float minAngle;
      uniform float time;
      uniform float gain;
      attribute vec4 spot;
      attribute vec3 tint;
      attribute vec4 blink;
      varying vec3 vTint;
      varying vec2 vCorner;
      varying float vDistance;
      varying float vNear;
      ${performChunk}
      ${swirlChunk}
      void main() {
        vec3 toEye = cameraPosition - spot.xyz;
        vDistance = length(toEye);
        float size = max(spot.w * 1.15, vDistance * minAngle);
        // 近くの電球だけ、にじみの分まで四角を広げる。遠くまで広げると塗る面積が増えて重い
        vNear = smoothstep(0.0022, 0.011, size / vDistance);
        float spread = mix(1.0, 3.2, vNear);
        // 壁や葉に埋もれないよう、少しだけ手前に出す
        vec4 view = viewMatrix * vec4(spot.xyz + toEye / vDistance * spot.w * 0.5, 1.0);
        view.xy += position.xy * 2.0 * size * spread;
        // 大きく描いた分だけ暗くして、遠くの光の塊が白く飛ぶのを防ぐ
        float level = 1.0 - blink.z * (0.5 + 0.5 * sin(time * blink.y + blink.x));
        vec3 lit = blink.w > 3.5 ? swirlBulb(tint, spot.xyz, blink.z) : tint * level;
        // 間引いた分は、残りの電球を明るくして補う
        float share = clamp(${THIN_DISTANCE.toFixed(1)} / vDistance, ${THIN_FLOOR.toFixed(2)}, 1.0);
        vTint = perform(lit, spot.xyz, blink.w, spot.x * 71.3 + spot.y * 37.7 + spot.z * 53.9) * gain * pow(spot.w * 1.15 / size, 0.7) / sqrt(share);
        vCorner = position.xy * 2.0 * spread;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float fogDensity;
      varying vec3 vTint;
      varying vec2 vCorner;
      varying float vDistance;
      varying float vNear;
      void main() {
        float r = length(vCorner);
        float edge = mix(1.0, 3.2, vNear);
        if (r > edge) discard;
        float core = 1.0 - smoothstep(mix(0.2, 0.34, vNear), mix(0.85, 0.5, vNear), r);
        float fade = 1.0 - r / edge;
        float halo = fade * fade * (0.05 + 0.3 / (1.0 + r * r * 5.0)) * vNear;
        // 芯の中心だけ白熱させ、色はにじみの側で見せる
        vec3 white = max(vTint.r, max(vTint.g, vTint.b)) * vec3(1.0, 0.9, 0.78);
        vec3 hot = mix(vTint, white, 0.4 * vNear * (1.0 - smoothstep(0.0, 0.42, r)));
        float clear = exp(-pow(vDistance * fogDensity, 2.0));
        gl_FragColor = vec4((hot * core * 1.25 + vTint * halo) * clear, core);
      }
    `
  });
