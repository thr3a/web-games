import { AdditiveBlending, DoubleSide, ShaderMaterial } from 'three';
import { FOG_DENSITY } from './materials';

/** オーロラの幕の材質。縦の筋がゆっくり流れ、上へ行くほど夜空に溶ける */
export const createVeilMaterial = (time: { value: number }) =>
  new ShaderMaterial({
    blending: AdditiveBlending,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { time, fogDensity: { value: FOG_DENSITY * 0.7 } },
    vertexShader: /* glsl */ `
      attribute vec3 tone;
      attribute vec4 extra;
      varying vec3 vWorld;
      varying vec2 vAt;
      varying float vStrength;
      varying float vSeed;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vAt = extra.xy;
        vStrength = extra.z;
        vSeed = tone.x;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform float fogDensity;
      varying vec3 vWorld;
      varying vec2 vAt;
      varying float vStrength;
      varying float vSeed;
      float hash(float p) {
        return fract(sin(p * 127.1 + vSeed * 31.7) * 43758.5453);
      }
      float noise(float p) {
        float i = floor(p);
        float f = fract(p);
        return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
      }
      void main() {
        float along = vAt.x;
        float up = vAt.y;
        // 細かな筋と大きなひだを、違う速さで横へ流す
        float rays = noise(along * 2.6 + time * 0.22) * 0.55 + noise(along * 7.0 - time * 0.3) * 0.45;
        float fold = noise(along * 0.32 - time * 0.09);
        float body = (0.25 + 0.95 * rays * rays) * (0.35 + 0.9 * fold);
        vec3 green = vec3(0.05, 0.95, 0.38);
        vec3 color = mix(vec3(1.0, 0.14, 0.6), green, smoothstep(0.02, 0.12, up));
        color = mix(color, vec3(0.05, 0.6, 0.75), smoothstep(0.25, 0.55, up));
        color = mix(color, vec3(0.48, 0.1, 1.0), smoothstep(0.45, 0.85, up));
        // 裾は明るく締まり、上は筋ごとに違う高さで消える
        float height = 0.55 + 0.45 * noise(along * 1.4 + 9.0 + time * 0.12);
        float fade = smoothstep(0.0, 0.035, up) * pow(max(0.0, 1.0 - up / height), 1.35);
        float hem = exp(-up * 14.0) * 0.6;
        float clear = exp(-pow(distance(cameraPosition, vWorld) * fogDensity, 2.0));
        gl_FragColor = vec4(color * body * (fade + hem * smoothstep(0.0, 0.03, up)) * vStrength * clear, 1.0);
      }
    `
  });
