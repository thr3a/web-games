import * as THREE from 'three';
import { createRandom, paint } from './art';

export const COLORS = {
  red: '#ad000c',
  cream: '#f0dcae',
  leather: '#947257',
  pattern: '#b8935a',
  piping: '#c8101c'
};

// 革のしぼ。細かいしわを高さの濃淡で描く。
const createGrain = () => {
  const random = createRandom(7);
  const texture = paint(
    512,
    512,
    (context) => {
      context.fillStyle = '#808080';
      context.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) {
        const shade = Math.round(90 + random() * 90);
        context.strokeStyle = `rgba(${shade},${shade},${shade},0.35)`;
        context.lineWidth = 0.6 + random() * 1.4;
        const [x, y, angle] = [random() * 512, random() * 512, random() * Math.PI];
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + Math.cos(angle) * 8, y + Math.sin(angle) * 5);
        context.stroke();
      }
    },
    false
  );
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

// タイヤの溝。横方向が円周、縦方向が断面。
const createTread = () => {
  const texture = paint(
    256,
    512,
    (context) => {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, 256, 512);
      context.strokeStyle = '#000000';
      context.lineWidth = 11;
      context.lineCap = 'round';
      for (const x of [-256, 0, 256]) {
        for (const [from, bend, to, shift] of [
          [262, 300, 372, 0],
          [250, 212, 140, 128]
        ]) {
          context.beginPath();
          context.moveTo(x + shift, from);
          context.quadraticCurveTo(x + shift + 60, bend, x + shift + 190, to);
          context.stroke();
        }
      }
      context.lineWidth = 8;
      context.beginPath();
      context.moveTo(0, 256);
      context.lineTo(256, 256);
      context.stroke();
    },
    false
  );
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(34, 1);
  return texture;
};

export const createMaterials = () => {
  const grain = createGrain();
  const metal = (color: string, roughness: number, metalness = 1) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const plain = (color: string, roughness: number) => new THREE.MeshStandardMaterial({ color, roughness });
  const lamp = (color: string, glow: string) =>
    new THREE.MeshPhysicalMaterial({
      color,
      emissive: glow,
      emissiveIntensity: 0,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.05
    });
  return {
    grain,
    paint: new THREE.MeshPhysicalMaterial({
      color: COLORS.red,
      roughness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.035,
      vertexColors: true
    }),
    redMetal: new THREE.MeshPhysicalMaterial({
      color: COLORS.red,
      roughness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.06
    }),
    cream: new THREE.MeshPhysicalMaterial({
      color: COLORS.cream,
      roughness: 0.45,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22
    }),
    creamShaded: new THREE.MeshPhysicalMaterial({
      color: COLORS.cream,
      roughness: 0.45,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      vertexColors: true
    }),
    piping: plain(COLORS.piping, 0.5),
    chrome: metal('#eef0f2', 0.06),
    silver: metal('#c3c6c9', 0.36),
    cast: metal('#b4b8bb', 0.5, 0.85),
    steel: metal('#8b8f93', 0.32),
    black: plain('#17181a', 0.48),
    rubber: plain('#1b1b1c', 0.78),
    tire: new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.82, bumpMap: createTread(), bumpScale: 2.2 }),
    grip: plain('#5a2c2a', 0.62),
    amber: lamp('#f08a10', '#ff7a00'),
    tail: lamp('#b3060d', '#ff1010'),
    led: lamp('#f4f6f8', '#fff4dc'),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.03,
      transparent: true,
      opacity: 0.16,
      clearcoat: 1,
      depthWrite: false
    }),
    mirror: metal('#f4f6f8', 0.02)
  };
};
export type Materials = ReturnType<typeof createMaterials>;
