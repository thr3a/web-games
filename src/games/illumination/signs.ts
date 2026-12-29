import {
  CanvasTexture,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Vector3
} from 'three';
import type { Facing } from './plan';

/** background が transparent なら文字だけを描く。isBrand は、字間を空けた欧文の店名 */
type SignLook = { text: string; background: string; color: string; isBrand?: boolean };

/** 板1枚の絵柄を、canvas いっぱいに描く */
export type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

export type SignBoard = {
  group: Group;
  /** 絵柄を描いた不透明な板。key が同じなら絵柄を使い回す。normal は板の表の向き */
  poster: (key: string, paint: Paint, at: Vector3, normal: Vector3, width: number, height: number) => void;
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

/** 絵柄を描く細かさ（1mあたりの画素数） */
const POSTER_DENSITY = 800;

const drawPoster = (paint: Paint, width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * POSTER_DENSITY);
  canvas.height = Math.round(height * POSTER_DENSITY);
  const context = canvas.getContext('2d');
  if (context) paint(context, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // 斜めや遠くから見ても、細い字がちらつかないようにする
  texture.anisotropy = 8;
  return texture;
};

export const createSignBoard = (): SignBoard => {
  const group = new Group();
  const geometry = new PlaneGeometry(1, 1);
  const materials = new Map<string, MeshBasicMaterial>();

  return {
    group,
    poster: (key, paint, at, normal, width, height) => {
      const name = `poster|${key}`;
      const material =
        materials.get(name) ?? new MeshBasicMaterial({ map: drawPoster(paint, width, height), color: 0xb4b4b4 });
      materials.set(name, material);
      const mesh = new Mesh(geometry, material);
      mesh.position.copy(at);
      mesh.lookAt(at.clone().add(normal));
      mesh.scale.set(width, height, 1);
      group.add(mesh);
    },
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
