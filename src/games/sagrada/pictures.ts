// ステンドグラスなどの画像。ガラスを差し替えるときは PICTURE_URLS の画像と panes.ts の枠の位置を合わせて変える。

import { DataTexture, LinearMipmapLinearFilter, SRGBColorSpace, Texture } from 'three';
import { loadImage } from './loadImage';

export const PICTURE_URLS = {
  glass: '/sagrada/glass.webp',
  emblems: '/sagrada/emblems.webp',
  band: '/sagrada/band.webp',
  jmj: '/sagrada/jmj.webp',
  passion: '/sagrada/passion.webp',
  nativity: '/sagrada/nativity.webp',
  joseph: '/sagrada/joseph.webp',
  chapels: '/sagrada/chapels.webp',
  cool0: '/sagrada/cool0.webp',
  cool: '/sagrada/cool.webp',
  cool2: '/sagrada/cool2.webp',
  warm0: '/sagrada/warm0.webp',
  warm: '/sagrada/warm.webp',
  warm2: '/sagrada/warm2.webp'
};

export type PictureName = keyof typeof PICTURE_URLS;

// 焼き込み済みの光の格子（明るさと、光が来る向きの偏り）
export const LIGHT_URL = '/sagrada/light.webp';
export const LIGHT_LEAN_URL = '/sagrada/light-lean.webp';

const pictures = new Map<string, HTMLImageElement>();

const halved = (picture: HTMLImageElement) => {
  const canvas = document.createElement('canvas');
  canvas.width = picture.width / 2;
  canvas.height = picture.height / 2;
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
};

export const loadPictures = async () => {
  await Promise.all(
    Object.entries(PICTURE_URLS).map(async ([key, url]) => {
      if (pictures.has(key)) return;
      try {
        pictures.set(key, await loadImage(url));
      } catch {
        // 読めなかった絵は、白い画像で代わりにする
      }
    })
  );
};

// high でなければ、大きい絵を半分に縮めて GPU メモリを節約する
export const pictureTexture = (key: PictureName, high: boolean): Texture => {
  const picture = pictures.get(key);
  if (!picture) {
    const blank = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    blank.needsUpdate = true;
    return blank;
  }
  const texture = new Texture(!high && picture.width > 900 ? halved(picture) : picture);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
};
