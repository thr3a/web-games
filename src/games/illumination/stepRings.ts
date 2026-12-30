import {
  CustomBlending,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  Sphere,
  Vector3
} from 'three';
import { GREEN, MAGENTA, PURPLE, TEAL } from './aurora';
import type { Rgb } from './boxes';
import type { Pose } from './figures';
import { cellAt, type Grid } from './grid';
import { FOG_DENSITY } from './materials';
import { GOLD, ICE } from './palette';
import { PLAN } from './plan';

/** 輪が生まれてから消えるまでの秒数 */
const LIFE = 3.6;
/** 広がりきった輪の半径 */
const RADIUS = 1.75;
/** 同時に残せる輪の数。超えたら古いものから使い回す */
const POOL = 256;
/** 次の輪を出すまでに大人が歩く距離。毎歩だと輪が重なり合って、1つずつの広がりが見えなくなる */
const SPACING = 1.35;
/** 一度にこれより遠くへ動いたら、歩いたのではなく移されたとみなす */
const LEAP = 2.2;
/** ぼけた縁まで収まる、板の一辺の半分 */
const REACH = 2.4;
/** 通行人の輪の色。主人公だけを金色にして見分ける */
const TINTS: readonly Rgb[] = [GREEN, TEAL, ICE, PURPLE, MAGENTA];

const createRingMaterial = () =>
  new ShaderMaterial({
    // 輪の陰は下の雪を少し隠し、光は雪に足し合わせる
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    transparent: true,
    depthWrite: false,
    // 遠くの床とちらつかないようにする
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: { time: { value: 0 }, fogDensity: { value: FOG_DENSITY } },
    vertexShader: /* glsl */ `
      uniform float time;
      attribute vec3 spot;
      attribute vec4 tint;
      varying vec2 vAt;
      varying vec3 vWorld;
      varying vec3 vTint;
      varying float vAge;
      void main() {
        vAge = time - tint.w;
        vTint = tint.rgb;
        // 子どもの輪は、背丈に合わせて小さくする
        vAt = position.xz;
        vWorld = vec3(spot.x + position.x * spot.z, 0.015, spot.y + position.z * spot.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        // 消えたものと、床の映り込みを撮るとき（カメラが床の下にある）は描かない
        if (vAge < 0.0 || vAge > ${LIFE.toFixed(1)} || cameraPosition.y < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float fogDensity;
      varying vec2 vAt;
      varying vec3 vWorld;
      varying vec3 vTint;
      varying float vAge;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      // 遅れて生まれる輪1本。x は明るさ、y は輪の外側で正、内側で負になる
      vec2 ringAt(float away, float delay) {
        float age = vAge - delay;
        if (age <= 0.0) return vec2(0.0);
        float t = clamp(age / (${LIFE.toFixed(1)} - delay), 0.0, 1.0);
        // 勢いよく広がり始めて、だんだんゆるやかになる。途中で少しだけ伸び縮みさせて、ふわんと弾ませる
        float radius = ${RADIUS.toFixed(2)} * (1.0 - pow(1.0 - t, 2.4)) + 0.07 * sin(age * 6.5) * exp(-age * 1.6);
        // 広がるほど輪郭をぼかして、溶けるように消す
        float width = mix(0.09, 0.3, t);
        float across = (away - radius) / width;
        float level = exp(-across * across) * smoothstep(0.0, 0.25, age) * pow(1.0 - t, 1.5);
        return vec2(level, clamp(across, -1.0, 1.0));
      }
      void main() {
        float away = length(vAt);
        vec2 toEye = normalize(cameraPosition.xz - vWorld.xz + 0.0001);
        float facing = dot(vAt / max(away, 0.001), toEye);

        // 1つの足取りから、だんだん淡くなる輪が3本続く
        vec3 glow = vec3(0.0);
        float shade = 0.0;
        for (int i = 0; i < 3; i++) {
          float order = float(i);
          vec2 ring = ringAt(away, order * 0.42);
          float power = ring.x * (1.0 - order * 0.3);
          // カメラを向いた斜面を明るく、反対側を暗くして、雪が輪の形にふくらんだように見せる
          float slope = facing * ring.y;
          glow += vTint * power * (0.95 + 0.4 * slope);
          shade += power * max(0.0, -slope) * 0.3;
        }
        // 足元に、輪の生まれる淡い光をにじませる
        glow += vTint * exp(-away * away * 5.0) * smoothstep(0.0, 0.15, vAge) * exp(-vAge * 1.8) * 0.5;

        // 輪が通るところで、雪の粒がきらめく
        float near = 1.0 - smoothstep(4.0, 14.0, distance(cameraPosition, vWorld));
        float grain = hash(floor(vWorld.xz * 55.0));
        glow *= 0.9 + 0.2 * grain + step(0.98, grain) * 2.5 * near;

        float inside = 1.0 - smoothstep(${(REACH - 0.4).toFixed(2)}, ${REACH.toFixed(2)}, away);
        float fog = distance(cameraPosition, vWorld) * fogDensity;
        float clear = exp(-fog * fog) * inside;
        gl_FragColor = vec4(glow * clear, min(shade, 0.35) * clear);
      }
    `
  });

/** 歩いている1人。x・z は最後に輪を出した位置 */
type Tracker = { x: number; z: number; tint: Rgb; scale: number };

/** 雪原を歩く主人公と通行人の足元から、ふわりと広がって消える光の輪 */
export const createStepRings = (grid: Grid, passersby: readonly Pose[]) => {
  const area = PLAN.areas.find(({ kind }) => kind === 'snow');
  const material = createRingMaterial();
  const geometry = new InstancedBufferGeometry();
  const corners = [-REACH, 0, -REACH, REACH, 0, -REACH, REACH, 0, REACH, -REACH, 0, REACH];
  geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
  // 表を上に向ける並び。逆にすると裏面とみなされ、何も描かれない
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  // 輪の中心と大きさ、色と生まれた時刻
  const spots = new InstancedBufferAttribute(new Float32Array(POOL * 3), 3).setUsage(DynamicDrawUsage);
  const tints = new InstancedBufferAttribute(new Float32Array(POOL * 4).fill(-1000), 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute('spot', spots);
  geometry.setAttribute('tint', tints);
  geometry.instanceCount = POOL;
  if (area) {
    const center = new Vector3((area.x0 + area.x1) / 2, 0, (area.z0 + area.z1) / 2);
    geometry.boundingSphere = new Sphere(center, Math.hypot(area.x1 - area.x0, area.z1 - area.z0) / 2 + REACH);
  }
  const mesh = new Mesh(geometry, material);
  mesh.visible = false;

  let time = 0;
  let last = -LIFE;
  let next = 0;

  const track = (tint: Rgb, scale: number): Tracker => ({ x: Number.POSITIVE_INFINITY, z: 0, tint, scale });
  const hero = track(GOLD, 1);
  const others = passersby.map(({ scale }, i) => track(TINTS[i % TINTS.length], scale));

  const spread = ({ x, z, tint, scale }: Tracker) => {
    const cell = cellAt(grid, x, z);
    if (cell < 0 || grid.kind[cell] !== 'snow') return;
    spots.setXYZ(next, x, z, scale);
    tints.setXYZW(next, tint[0], tint[1], tint[2], time);
    spots.needsUpdate = true;
    tints.needsUpdate = true;
    next = (next + 1) % POOL;
    last = time;
  };

  const follow = (tracker: Tracker, x: number, z: number) => {
    const distance = Math.hypot(x - tracker.x, z - tracker.z);
    if (distance < SPACING * tracker.scale) return;
    tracker.x = x;
    tracker.z = z;
    if (distance <= LEAP) spread(tracker);
  };

  return {
    mesh,
    /** 通行人が動いた後に呼ぶ */
    update: (delta: number, playerX: number, playerZ: number) => {
      time += delta;
      material.uniforms.time.value = time;
      follow(hero, playerX, playerZ);
      passersby.forEach(({ x, z }, i) => {
        follow(others[i], x, z);
      });
      mesh.visible = time - last < LIFE;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    }
  };
};
