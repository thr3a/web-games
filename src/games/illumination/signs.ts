import { CanvasTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { Facing } from './plan';

/** background が transparent なら文字だけを描く。isBrand は、字間を空けた欧文の店名 */
type SignLook = { text: string; background: string; color: string; isBrand?: boolean };

export type SignBoard = {
  group: Group;
  add: (look: SignLook, x: number, y: number, z: number, width: number, height: number, facing: Facing) => void;
  dispose: () => void;
};

const FONT = '"Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif';

const BRAND_FONT = '"Optima", "Futura", "Avenir Next", "Helvetica Neue", Arial, sans-serif';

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
  const size = Math.min(canvas.height * 0.68, (canvas.width * 0.9) / letters.length);
  if (look.isBrand) {
    context.font = `500 ${size}px ${BRAND_FONT}`;
    context.letterSpacing = `${size * 0.22}px`;
  } else {
    context.font = `bold ${size}px ${FONT}`;
  }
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
      const key = `${look.text}|${look.background}|${look.color}|${ratio}`;
      const material =
        materials.get(key) ??
        new MeshBasicMaterial({
          map: drawSign(look, width / height),
          color: 0xb4b4b4,
          transparent: look.background === 'transparent'
        });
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
