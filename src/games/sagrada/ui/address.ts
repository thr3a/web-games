// 視点・光・画質を URL に残す。初期値と同じものは書かない。

import { sagrada, type ViewName } from '../sagrada';
import type { Lighting } from '../types';

export const LIGHTINGS: Record<Lighting, string> = {
  daylight: 'Daylight',
  golden: 'Golden hour',
  evening: 'Evening'
};

// Object.keys は string[] を返すので、キーの型を戻すために as を使う
export const VIEW_NAMES = Object.keys(sagrada.views) as ViewName[];
export const LIGHTING_NAMES = Object.keys(LIGHTINGS) as Lighting[];

export type Address = { view: ViewName; lighting: Lighting; high: boolean };

export const readAddress = (search: string): Address => {
  const params = new URLSearchParams(search);
  return {
    view: VIEW_NAMES.find((name) => name === params.get('view')) ?? 'Nave',
    lighting: LIGHTING_NAMES.find((name) => name === params.get('time')) ?? 'daylight',
    high: params.get('detail') !== 'standard'
  };
};

export const writeAddress = ({ view, lighting, high }: Address) => {
  const params = new URLSearchParams();
  if (view !== 'Nave') params.set('view', view);
  if (lighting !== 'daylight') params.set('time', lighting);
  if (!high) params.set('detail', 'standard');
  const search = params.toString();
  return search ? `?${search}` : '';
};
