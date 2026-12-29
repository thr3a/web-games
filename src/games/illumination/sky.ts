import {
  BackSide,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry
} from 'three';
import { FOG_COLOR } from './materials';
import { createRandom } from './random';

/** 晴れた冬の夜空。地平線だけ街明かりで少し明るい */
export const createSky = () => {
  const group = new Group();
  const domeGeometry = new SphereGeometry(500, 24, 16);
  const domeMaterial = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { horizon: { value: FOG_COLOR } },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 horizon;
      varying vec3 vDirection;
      void main() {
        float height = clamp(normalize(vDirection).y, 0.0, 1.0);
        vec3 zenith = vec3(0.0016, 0.0024, 0.0085);
        gl_FragColor = vec4(mix(horizon * 1.5, zenith, pow(height, 0.45)), 1.0);
      }
    `
  });
  const dome = new Mesh(domeGeometry, domeMaterial);
  dome.renderOrder = -1;

  const random = createRandom(3);
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < 420; i++) {
    const angle = random.range(0, Math.PI * 2);
    const y = random.range(0.18, 1);
    const flat = Math.sqrt(1 - y * y);
    positions.push(Math.cos(angle) * flat * 460, y * 460, Math.sin(angle) * flat * 460);
    const strength = random.next() ** 3 * 0.8 + 0.12;
    colors.push(strength * 0.9, strength * 0.95, strength);
  }
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  starGeometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const starMaterial = new PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false });
  group.add(dome, new Points(starGeometry, starMaterial));

  return {
    group,
    dispose: () => {
      for (const item of [domeGeometry, domeMaterial, starGeometry, starMaterial]) item.dispose();
    }
  };
};
