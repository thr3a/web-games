import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { buildChapel, chapelMeshes } from './chapel';
import { createControls } from './controls';
import { addDetail, type DetailTextures } from './detail';
import { BAY_COUNT, bayCenter, CROWN_Y, EYE_HEIGHT, HALF_LENGTH, HALF_WIDTH, WINDOW } from './dims';
import { createSurfaceMaterial } from './materials';
import { applyPose, createWalker, dragLook, stepWalker, type WalkInput } from './movement';
import { CLOSE_UPS, isPainting } from './paintings';
import { createPull } from './pull';
import { createFloorReflection } from './reflection';
import { LIGHT, SURFACES } from './surfaces';

export type SistineEvents = {
  onProgress: (ratio: number) => void;
  onReady: () => void;
  onError: (message: string) => void;
};
export type SistineController = { destroy: () => void };

const ASSETS = `${import.meta.env.BASE_URL}sistine/`;
const EXPOSURE = 5.2;
const FIELD_OF_VIEW = 60;
const MAX_FRAME_TIME = 0.1;
// カーソルの下に絵があるかを調べ直す間隔（秒）
const CURSOR_INTERVAL = 0.1;
const STILL: WalkInput = { forward: 0, right: 0, lookYaw: 0, lookPitch: 0 };

// 絵を引き寄せている間、堂内を暗くぼかす
const VEIL = {
  uniforms: {
    tDiffuse: { value: null },
    uAmount: { value: 0 },
    uSize: { value: new THREE.Vector2(1, 1) }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uAmount;
    uniform vec2 uSize;
    varying vec2 vUv;
    void main() {
      vec3 sum = vec3( 0.0 );
      // 渦巻き状に並べた 28 点の平均
      for ( int i = 0; i < 28; i ++ ) {
        float radius = sqrt( ( float( i ) + 0.5 ) / 28.0 ) * 13.0 * uAmount;
        float angle = float( i ) * 2.39996;
        vec2 at = vUv + vec2( cos( angle ), sin( angle ) ) * radius / uSize;
        sum += min( texture2D( tDiffuse, at ).rgb, vec3( 2.0 ) );
      }
      gl_FragColor = vec4( sum / 28.0 * mix( 1.0, 0.16, uAmount ), 1.0 );
    }`
};

// 仕上げ: 周辺をわずかに暗くし、暗部の縞が出ないよう細かい粒を足す
const FINISH = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    varying vec2 vUv;
    float random( vec2 p ) {
      vec3 q = fract( vec3( p.xyx ) * 0.1031 );
      q += dot( q, q.yzx + 33.33 );
      return fract( ( q.x + q.y ) * q.z );
    }
    void main() {
      vec4 color = texture2D( tDiffuse, vUv );
      // AgX は明るい窓でも色が転ばない代わりに眠い絵になるので、コントラストと彩度を足す
      color.rgb = pow( color.rgb, vec3( 1.12 ) ) * 1.04;
      float luma = dot( color.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
      color.rgb = max( vec3( 0.0 ), mix( vec3( luma ), color.rgb, 1.08 ) );
      vec2 center = vUv - 0.5;
      color.rgb *= 1.0 - dot( center, center ) * 0.28;
      color.rgb += ( random( gl_FragCoord.xy + fract( uTime ) * 61.0 ) - 0.5 ) * 0.012;
      gl_FragColor = color;
    }`
};

type LightFile = { width: number; height: number; data: Uint32Array };

const loadLight = async (signal: AbortSignal): Promise<LightFile> => {
  const response = await fetch(`${ASSETS}light.bin`, { signal });
  if (!response.ok) throw new Error(`light.bin: ${response.status}`);
  const words = new Uint32Array(await response.arrayBuffer());
  return { width: words[0], height: words[1], data: words.subarray(2) };
};

const createLightMap = ({ width, height, data }: LightFile) => {
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBFormat, THREE.UnsignedInt5999Type);
  texture.internalFormat = 'RGB9_E5';
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.channel = 1;
  texture.needsUpdate = true;
  return texture;
};

const createSun = () => {
  const sun = new THREE.DirectionalLight(new THREE.Color().setRGB(...LIGHT.sun), 1);
  const direction = new THREE.Vector3(...LIGHT.sunDirection);
  sun.target.position.set(0, CROWN_Y / 2, 0);
  sun.position.copy(sun.target.position).addScaledVector(direction, 45);
  sun.castShadow = true;
  sun.updateMatrixWorld();
  sun.target.updateMatrixWorld();
  // 影の範囲を、光の向きから見た礼拝堂の外形にぴったり合わせる
  const view = new THREE.Matrix4().lookAt(sun.position, sun.target.position, new THREE.Vector3(0, 1, 0));
  view.setPosition(sun.position).invert();
  const bounds = new THREE.Box3();
  for (const x of [-HALF_WIDTH - 1.2, HALF_WIDTH + 1.2]) {
    for (const y of [0, CROWN_Y]) {
      for (const z of [-HALF_LENGTH, HALF_LENGTH]) bounds.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(view));
    }
  }
  const { camera } = sun.shadow;
  camera.left = bounds.min.x;
  camera.right = bounds.max.x;
  camera.bottom = bounds.min.y;
  camera.top = bounds.max.y;
  camera.near = 1;
  camera.far = -bounds.min.z + 1;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  // 太陽の見かけの大きさによる縁のぼけ。約 10m 先の床で 10cm ほどになる。
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 25;
  return sun;
};

// 影を落とすだけの外壁。内壁は厚みのない面なので、これがないと継ぎ目から日が細く漏れる。
const createShell = () => {
  const gap = 0.3;
  const top = CROWN_Y + 0.6;
  const end = HALF_LENGTH + 0.6;
  // 窓の穴は、奥へすぼまる窓の抱きの、この深さでの断面より少しだけ小さくする
  const at = gap / WINDOW.depth;
  const margin = 0.01;
  const narrow = 1 - (1 - WINDOW.taper) * at;
  const shorten = 1 - ((1 - WINDOW.taper) / 2) * at;
  const middle = (WINDOW.sillY + WINDOW.archY) / 2;
  const height = (y: number) => middle + (y - middle) * shorten;
  const radiusX = WINDOW.halfWidth * narrow - margin;
  const radiusY = WINDOW.halfWidth * shorten - margin;
  const wall = new THREE.Shape([
    new THREE.Vector2(-end, -1),
    new THREE.Vector2(end, -1),
    new THREE.Vector2(end, top),
    new THREE.Vector2(-end, top)
  ]);
  for (let i = 0; i < BAY_COUNT; i++) {
    // 回転させて壁に立てると横軸が -z を向く
    const center = -bayCenter(i);
    const hole = new THREE.Path();
    hole.moveTo(center - radiusX, height(WINDOW.sillY) + margin);
    hole.lineTo(center + radiusX, height(WINDOW.sillY) + margin);
    hole.lineTo(center + radiusX, height(WINDOW.archY));
    hole.absellipse(center, height(WINDOW.archY), radiusX, radiusY, 0, Math.PI, false);
    hole.closePath();
    wall.holes.push(hole);
  }
  const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const wallGeometry = new THREE.ShapeGeometry(wall, 24);
  const plane = new THREE.PlaneGeometry(1, 1);
  const group = new THREE.Group();
  const south = new THREE.Mesh(wallGeometry, material);
  south.position.x = -HALF_WIDTH - gap;
  south.rotation.y = Math.PI / 2;
  // 太陽は入口側から少し傾いて差すので、入口の壁の外にも置く
  const back = new THREE.Mesh(plane, material);
  back.scale.set(HALF_WIDTH * 2 + 1, top + 1, 1);
  back.position.set(0, (top - 1) / 2, HALF_LENGTH + gap);
  const roof = new THREE.Mesh(plane, material);
  roof.scale.set(HALF_WIDTH * 2 + 1, end * 2, 1);
  roof.position.y = top;
  roof.rotation.x = Math.PI / 2;
  for (const mesh of [south, back, roof]) {
    mesh.castShadow = true;
    group.add(mesh);
  }
  return { group, disposables: [wallGeometry, plane, material] };
};

export const createSistine = (parent: HTMLElement, events: SistineEvents): SistineController => {
  const disposables: { dispose: () => void }[] = [];
  const abort = new AbortController();
  let disposed = false;
  let animation = 0;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  // 光も形も動かないので、影は最初の 1 回だけ描く
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  parent.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0a08);
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.05, 80);
  camera.rotation.order = 'YXZ';
  const sun = createSun();
  const shell = createShell();
  scene.add(sun, sun.target, shell.group);
  disposables.push(...shell.disposables);

  const walker = createWalker();
  applyPose(walker, window.location.search);
  const front = new THREE.Scene();
  const meshes: THREE.Mesh[] = [];
  const materialNames = new Map<THREE.Object3D, string>();
  const images = new Map<string, THREE.Texture>();
  const detail: DetailTextures = { closeUps: [], plaster: new THREE.Texture() };
  const materialOf = (mesh: THREE.Object3D) => materialNames.get(mesh) ?? '';
  const pull = createPull({ scene, front, camera, meshes, materialOf, images, detail });
  const controls = createControls(renderer.domElement, {
    onDrag: (dx, dy) => {
      if (pull.isHolding()) pull.drag(dx, dy);
      else dragLook(walker, dx, dy, Math.max(1, parent.clientHeight), THREE.MathUtils.degToRad(FIELD_OF_VIEW));
    },
    onClick: pull.click,
    onZoom: pull.zoom,
    onHover: pull.hover,
    onBack: pull.back
  });

  const floor = new THREE.Group();
  scene.add(floor);
  const reflection = createFloorReflection(floor);

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
  );
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.022, 0.55, 1.6);
  const veil = new ShaderPass(VEIL);
  const frontPass = new RenderPass(front, camera);
  frontPass.clear = false;
  frontPass.clearDepth = true;
  const output = new OutputPass();
  const finish = new ShaderPass(FINISH);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(veil);
  composer.addPass(frontPass);
  composer.addPass(output);
  composer.addPass(finish);
  disposables.push(composer, bloom, veil, output, finish, reflection, sun);

  const resize = () => {
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer.setSize(width, height);
    pull.resize(width, height);
    veil.uniforms.uSize.value.set(width, height);
    const ratio = renderer.getPixelRatio();
    reflection.resize(width * ratio, height * ratio);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(parent);
  resize();

  const syncCamera = () => {
    camera.position.set(walker.x, EYE_HEIGHT, walker.z);
    camera.rotation.set(walker.pitch, walker.yaw, 0);
  };

  let cursorWait = 0;
  // 描画のたびに調べると重いので、間をあける
  const updateCursor = (dt: number) => {
    cursorWait -= dt;
    if (cursorWait > 0 && !controls.isDragging()) return;
    cursorWait = CURSOR_INTERVAL;
    const at = controls.pointer();
    const { style } = renderer.domElement;
    if (controls.isDragging()) style.cursor = 'grabbing';
    else if (at) style.cursor = pull.cursorAt(at.x, at.y);
  };

  let previous = 0;
  const frame = (now: number) => {
    animation = requestAnimationFrame(frame);
    // 重い描画の直後は、時刻が前後することがある
    const dt = THREE.MathUtils.clamp((now - previous) / 1000, 0, MAX_FRAME_TIME);
    previous = now;
    const input = controls.read();
    // 絵を引き寄せている間は、キーで絵の中を動く
    stepWalker(walker, pull.isHolding() ? STILL : input, dt);
    syncCamera();
    const veilAmount = pull.update(dt, input);
    veil.uniforms.uAmount.value = veilAmount;
    veil.enabled = veilAmount > 0;
    frontPass.enabled = pull.isHolding();
    updateCursor(dt);
    reflection.render(renderer, scene, camera);
    finish.uniforms.uTime.value = now / 1000;
    composer.render(dt);
  };

  // 映り込み用に、堂内の中央から見た全方位の画像を作る
  const captureEnvironment = () => {
    const cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const probe = new THREE.CubeCamera(0.1, 80, cube);
    probe.position.set(0, 5, -2);
    scene.add(probe);
    probe.update(renderer, scene);
    scene.remove(probe);
    const generator = new THREE.PMREMGenerator(renderer);
    const environment = generator.fromCubemap(cube.texture);
    scene.environment = environment.texture;
    disposables.push(environment);
    generator.dispose();
    cube.dispose();
  };

  const load = async () => {
    const chapel = buildChapel();
    const chapelParts = chapelMeshes(chapel);
    const files = new Set(chapelParts.flatMap(({ material }) => SURFACES[material].texture ?? []));
    let done = 0;
    const total = files.size + CLOSE_UPS.length + 1;
    const count = <T>(value: T) => {
      done++;
      if (!disposed) events.onProgress(done / total);
      return value;
    };
    const loader = new THREE.TextureLoader();
    const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    const loadImage = async (file: string) => {
      const texture = count(await loader.loadAsync(`${ASSETS}${file}.webp`));
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = anisotropy;
      disposables.push(texture);
      return texture;
    };
    const [light, closeUps] = await Promise.all([
      loadLight(abort.signal).then(count),
      Promise.all(
        CLOSE_UPS.map(async ({ file }) => {
          const texture = await loadImage(file);
          // 引き寄せるまで使わないので、先に GPU へ送っておかないと、クリックした瞬間に止まる
          if (!disposed) renderer.initTexture(texture);
          return texture;
        })
      ),
      ...[...files].map(async (file) => {
        images.set(file, await loadImage(file));
      })
    ]);
    if (disposed) return;
    if (light.width !== chapel.atlas.width || light.height !== chapel.atlas.height) {
      throw new Error('light.bin が今の形状と合いません（tools/sistineBake.ts で焼き直してください）');
    }
    const lightMap = createLightMap(light);
    disposables.push(lightMap);

    // 漆喰の画像は壁の材質でも使うので、読み込んだものを共有する
    const plaster = images.get(SURFACES.plaster.texture ?? '');
    if (plaster) {
      plaster.wrapS = THREE.RepeatWrapping;
      plaster.wrapT = THREE.RepeatWrapping;
      detail.plaster = plaster;
    }
    detail.closeUps = closeUps;

    for (const mesh of chapelParts) {
      const surface = SURFACES[mesh.material];
      let map = surface.texture ? (images.get(surface.texture) ?? null) : null;
      if (map && surface.repeat) {
        // 同じ画像を違う倍率で使う材質があるので、設定だけ別に持つ
        map = map.clone();
        map.repeat.set(...surface.repeat);
        disposables.push(map);
      }
      if (map) {
        map.wrapS = THREE.RepeatWrapping;
        map.wrapT = THREE.RepeatWrapping;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(mesh.uvs, 2));
      geometry.setAttribute('uv1', new THREE.BufferAttribute(mesh.lightUvs, 2));
      geometry.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
      const material = createSurfaceMaterial(mesh.material, surface, map, lightMap, reflection);
      if (isPainting(mesh.material)) addDetail(material, mesh.material, detail);
      const object = new THREE.Mesh(geometry, material);
      // 窓ガラスは太陽を通す
      object.castShadow = mesh.material !== 'glass';
      object.receiveShadow = mesh.material !== 'glass';
      (mesh.material === 'floor' ? floor : scene).add(object);
      materialNames.set(object, mesh.material);
      meshes.push(object);
      disposables.push(geometry, material);
    }
    renderer.shadowMap.needsUpdate = true;
    captureEnvironment();
    events.onReady();
    previous = performance.now();
    animation = requestAnimationFrame(frame);
  };

  load().catch((error: unknown) => {
    if (disposed) return;
    console.error(error);
    events.onError('礼拝堂のデータを読み込めませんでした。通信状況を確認して、再読み込みしてください。');
  });

  return {
    destroy: () => {
      disposed = true;
      abort.abort();
      cancelAnimationFrame(animation);
      observer.disconnect();
      controls.destroy();
      pull.destroy();
      for (const item of disposables) item.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
};
