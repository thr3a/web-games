import {
  CanvasTexture,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace
} from 'three';
import type { Facing } from './plans';

type SignLook = { text: string; background: string; color: string; vertical?: boolean };

export type SignBoard = {
  group: Group;
  add: (look: SignLook, x: number, y: number, z: number, width: number, height: number, facing: Facing) => void;
  dispose: () => void;
};

const FONT = '"Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif';

const drawSign = (look: SignLook, ratio: number) => {
  const canvas = document.createElement('canvas');
  const short = 128;
  canvas.width = ratio >= 1 ? Math.round(short * ratio) : short;
  canvas.height = ratio >= 1 ? short : Math.round(short / ratio);
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  if (!context) return texture;

  context.fillStyle = look.background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = look.color;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const letters = [...look.text];
  if (look.vertical) {
    const step = (canvas.height * 0.92) / letters.length;
    context.font = `bold ${Math.min(step * 0.92, canvas.width * 0.8)}px ${FONT}`;
    letters.forEach((letter, index) => {
      // 縦書きでは長音記号も縦になる
      const upright = letter === 'ー' ? '｜' : letter;
      context.fillText(upright, canvas.width / 2, canvas.height * 0.04 + step * (index + 0.5));
    });
    return texture;
  }
  const size = Math.min(canvas.height * 0.68, (canvas.width * 0.9) / letters.length);
  context.font = `bold ${size}px ${FONT}`;
  context.fillText(look.text, canvas.width / 2, canvas.height * 0.54);
  return texture;
};

export const createSignBoard = (): SignBoard => {
  const group = new Group();
  const geometry = new PlaneGeometry(1, 1);
  const materials = new Map<string, MeshBasicMaterial>();

  return {
    group,
    add: (look, x, y, z, width, height, [nx, nz]) => {
      const ratio = Math.round((width / height) * 10) / 10;
      const key = `${look.text}|${look.background}|${ratio}`;
      const material =
        materials.get(key) ?? new MeshBasicMaterial({ map: drawSign(look, width / height), color: 0xb4b4b4 });
      materials.set(key, material);
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, 1);
      mesh.rotation.y = Math.atan2(nx, nz);
      group.add(mesh);
    },
    dispose: () => {
      geometry.dispose();
      for (const material of materials.values()) {
        material.map?.dispose();
        material.dispose();
      }
    }
  };
};

/** 上から見たときだけ出す地名ラベル */
export const createLabel = (text: string, height: number, background: string) => {
  const ratio = [...text].length * 0.78 + 0.7;
  const material = new SpriteMaterial({
    map: drawSign({ text, background, color: '#ffffff' }, ratio),
    depthTest: false,
    fog: false
  });
  const sprite = new Sprite(material);
  sprite.scale.set(height * ratio, height, 1);
  sprite.renderOrder = 10;
  return {
    sprite,
    dispose: () => {
      material.map?.dispose();
      material.dispose();
    }
  };
};
