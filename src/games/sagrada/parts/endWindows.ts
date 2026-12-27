// 翼廊の端にある窓。

import { Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { lerp, TAU, UP } from '../math';
import type { Mesh } from '../mesh';
import { basis, createMesh, ring } from '../mesh';
import type { Model } from '../model';
import {
  archedOpening,
  moldingAlong,
  nearestPane,
  pairs,
  pointedArch,
  rectangle,
  reflectedColor,
  stairProfile
} from '../outline';
import type { PictureName } from '../pictures';
import type { PaneShape } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import { cos, PI, sin } from './nativity';

const roundPane = (mid: number, y: number, radius: number): PaneShape => ({
  mid: [mid, y],
  long: 2 * radius,
  wide: [2 * radius, 0],
  way: PI / 2
});

const lancetPane = (x: number, foot: number, top: number, width: number): PaneShape => ({
  mid: [x, (foot + top) / 2],
  long: top - foot,
  wide: [width, width],
  way: PI / 2
});

const panePoint = ({ mid, long, wide, way }: PaneShape, across: number, share: number): Vec2 => {
  const side = across * (wide[1] ? lerp(wide[0], wide[1], share) : wide[0]);
  const along = (share - 0.5) * long;
  return [mid[0] + cos(way) * along + sin(way) * side, mid[1] + sin(way) * along - cos(way) * side];
};

const paneShare = ({ mid, long, wide, way }: PaneShape, [x, y]: Vec2): Vec2 => {
  const offX = x - mid[0];
  const offY = y - mid[1];
  const share = (cos(way) * offX + sin(way) * offY) / long + 0.5;
  const width = wide[1] ? lerp(wide[0], wide[1], share) : wide[0];
  return [(sin(way) * offX - cos(way) * offY) / width, share];
};

const paneOutline = (pane: PaneShape, steps: number): Vec2[] => {
  const roundShare = pane.wide[1] / 2 / pane.long;
  return pane.wide[1]
    ? [
        panePoint(pane, -0.5, 0),
        panePoint(pane, 0.5, 0),
        ...Array.from({ length: steps + 1 }, (_, index): Vec2 => {
          const angle = (index / steps) * PI;
          return panePoint(pane, cos(angle) / 2, 1 - roundShare + sin(angle) * roundShare);
        })
      ]
    : Array.from({ length: steps * 2 }, (_, index): Vec2 => {
        const angle = (index / steps) * PI;
        return panePoint(pane, cos(angle) / 2, 0.5 + sin(angle) / 2);
      });
};

const END_WINDOWS = {
  cool: {
    mid: 26.35,
    rose: { y: 15.85, eye: 0.6, petals: 14, from: 0.76, to: 1.8, wide: [0.2, 0.58] },
    circles: { one: 12.65, two: 11.8, apart: 0.46, r: 0.4 },
    tiers: [
      [9.1, 10.55, 11.02],
      [6.65, 8, 8.45],
      [4.1, 5.5, 5.95]
    ],
    over: { x: 25.9, eye: 26.95, apart: 0.76, foot: 21.6, top: 23.4 }
  },
  warm: {
    mid: 26.6,
    rose: { y: 16.4, eye: 0.56, petals: 12, from: 0.72, to: 1.86, wide: [0.2, 0.64] },
    circles: { one: 13.95, two: 13.05, apart: 0.5, r: 0.41 },
    tiers: [
      [9.65, 11.65, 12.1],
      [6.75, 8.48, 8.97],
      [4.25, 5.72, 6.15]
    ],
    over: { x: 26.1, eye: 26.5, apart: 0.86, foot: 21.6, top: 23.8 }
  }
} satisfies Literal;

const PICTURE_LETTERS: Record<string, PictureName> = {
  n: 'nativity',
  p: 'passion',
  h: 'chapels',
  a: 'cool0',
  b: 'cool',
  c: 'cool2',
  d: 'warm0',
  e: 'warm',
  f: 'warm2'
};

const END_WINDOW_PANES = {
  cool: 'n8622 h1376 h5576 b5727 c2827 h9413 b2827 h6944 n2111 d6446 h0676 n5065 h1376 d5745 h3144 b3064 h9459 h6993 d3646 d6962 d1245 n8622 d2845 e4162 d7145 d2855 d6426 h8487 d8826 h0923 h2044 d6457 e4345 f3657 n6411 d1235 b7257 n3739 n7044 h1343 e4335 d8845 e2817 n5711 n8622 h0613 d1255 h8743 e2955 d7126 d8855 d4326 n6339 e6426 h1723 f4345 e6435 b7236 n7839 n6494 n3894 n7849 h6259 h8028 d7135 h8793 e3062 n6067 n7822 h4559 a1258 f8845 b7208 h8028 e1277 a8827 b4164 f8877',
  warm: 'b2818 n7811 n1411 p2148 h5576 a8827 h5544 n5665 h6976 n8611 h5513 d7145 h3844 p2132 a8858 h2093 f2826 h6623 p2116 h8423 h8776 n7973 h1313 h0628 h3144 a1181 d4345 b7236 e3608 h1787 n6411 p3064 p2116 n6494 p2132 n3784 a8858 c6508 c7064 p2116 b7218 f2826 d6469 a8847 n5696 h3144 a3518 d7108 d3669 p2148 p4032 p5916 p3064 h8043 h5923 h0644 n8611 h2076'
};

const endWindowPanes = (kind: 'cool' | 'warm'): PaneShape[] => {
  const { mid, rose, circles, tiers, over } = END_WINDOWS[kind];
  const panes = [roundPane(mid, rose.y, rose.eye)];
  for (let i = 0; i < rose.petals; i++) {
    const way = (i / rose.petals) * TAU + 0.11;
    const out = (rose.from + rose.to) / 2;
    panes.push({
      mid: [mid + cos(way) * out, rose.y + sin(way) * out],
      long: rose.to - rose.from,
      wide: rose.wide,
      way
    });
  }
  for (const x2 of [mid - 1.33, mid + 1.33]) {
    panes.push(roundPane(x2, circles.one, circles.r));
    for (const shift of [-circles.apart, circles.apart]) {
      panes.push(roundPane(x2 + shift, circles.two, circles.r));
    }
    tiers.forEach(([foot, top, circle]: Vec3, tier: number) => {
      for (const shift of [-0.67, 0, 0.67]) {
        panes.push(lancetPane(x2 + shift, foot, top + (shift ? 0 : 0.08), 0.48));
        panes.push(roundPane(x2 + shift, circle + (tier ? 0 : shift ? -0.1 : 0.15), 0.235));
      }
    });
  }
  if (kind === 'cool') {
    for (let i = 0; i < rose.petals; i++) {
      const angle = ((i + 0.5) / rose.petals) * TAU + 0.11;
      panes.push(roundPane(mid + cos(angle) * 1.83, rose.y + sin(angle) * 1.83, 0.12));
    }
  }
  panes.push({ mid: [over.x, over.eye], long: 2.9, wide: [1.36, 0], way: PI / 2 });
  for (const shift of [-over.apart, over.apart]) {
    panes.push(lancetPane(over.x + shift, over.foot, over.top, 0.5));
    if (kind === 'cool') {
      panes.push(roundPane(over.x + shift, 23.85, 0.24), roundPane(over.x + shift * 1.5, 25.1, 0.24));
    }
  }
  return panes;
};

export const buildEndWindows = (model: Model, way: number) => {
  const high = model.high;
  const kind = way < 0 ? 'warm' : 'cool';
  const passion = way < 0;
  const window = END_WINDOWS[kind];
  const { mid } = window;
  const spot: Vec2 = [mid, window.rose.y];
  const mesh = createMesh();
  const mesh2 = createMesh();
  const mesh3 = createMesh();
  const paneMeshes = new Map<PictureName, Mesh>();
  const facing = (z: number) => basis([0, 0, z], [1, 0, 0], UP, [0, 0, -1]);
  const panes = endWindowPanes(kind);
  const codes = END_WINDOW_PANES[kind].split(' ');
  const outlines = panes.map((pane) => paneOutline(pane, pane.long > 2.5 ? (high ? 12 : 6) : high ? 7 : 3));
  const lowerCount = outlines.length - (passion ? 3 : 7);
  panes.forEach((pane, index) => {
    const code = codes[index];
    const picture = PICTURE_LETTERS[code[0]];
    const { box, mean } = nearestPane(picture, +code.slice(1, 3) / 100, +code.slice(3) / 100);
    const mesh = paneMeshes.get(picture) ?? createMesh();
    const z = index < lowerCount ? 15.37 : 15.25;
    paneMeshes.set(picture, mesh);
    mesh.color(reflectedColor(mean)).flat(
      outlines[index].map(([x, y]): Vec3 => [x, y, z]),
      [0, 0, -1],
      outlines[index].map((spot): Vec2 => {
        const [across, along] = paneShare(pane, spot);
        return [lerp(box[0], box[2], 0.5 + across * 0.94), lerp(box[1], box[3], 0.015 + along * 0.97)];
      })
    );
  });
  const outline = archedOpening(mid, 4, spot[1], spot[1] + 2.5, 2.7, high ? 10 : 5);
  mesh.board(rectangle(mid - 2.8, mid + 2.8, 3.9, spot[1] + 2.6), outlines.slice(0, lowerCount), 0.1, facing(15.3), {
    edge: false,
    smooth: true
  });
  if (!passion) {
    moldingAlong(
      mesh2,
      ring(...spot, 1.98, 1.98, high ? 32 : 14),
      stairProfile(high ? 4 : 1, 0.56, 0.27),
      facing(15.3),
      true
    );
    for (const middle of [mid - 1.33, mid + 1.33]) {
      moldingAlong(
        mesh2,
        [[middle + 1.12, 4], ...pointedArch(middle, 12, 13.75, 1.12, high ? 9 : 4), [middle - 1.12, 4]],
        stairProfile(high ? 2 : 1, 0.2, 0.24),
        facing(15.3)
      );
    }
    mesh2.box(mid - 0.2, mid + 0.2, 4, 12.3, 14.86, 15.3, 0, ['+z', 'bottom']);
  }
  for (const [, , y] of window.tiers.slice(1)) {
    mesh2.box(mid - 2.65, mid + 2.65, y + 0.32, y + 0.46, 15.1, 15.29, 0, ['+z']);
  }
  mesh3.board(rectangle(22.35, 31.6, 0, 30.6), [outline, ...outlines.slice(lowerCount)], 0.35, facing(15), {
    edge: false
  });
  for (const [low, high2, z] of [
    [2.85, 3.05, 14.72],
    [3.75, 4, 14.8],
    [0, 0.5, 14.35],
    [0.5, 1.6, 14.8]
  ]) {
    mesh2.box(22.35, 31.3, low, high2, z, 15, 0, ['+z']);
  }
  const mesh4 = createMesh().upright(pairs([22.36, 15, 22.36, 16.4]), 18, 31.5);
  for (const side of [1, -1]) {
    const matrix = new Matrix4().makeScale(way, 1, side);
    model.add(passion ? MATERIALS.concrete : MATERIALS.dressed, mesh2, matrix);
    model.add(passion ? MATERIALS.concrete : MATERIALS.altar, mesh, matrix);
    model.add(passion ? MATERIALS.concrete : MATERIALS.ashlar, mesh3, matrix);
    if (side > 0) {
      model.add(passion ? MATERIALS.concrete : MATERIALS.ashlar, mesh4, matrix);
    }
    for (const [picture, $Mesh] of paneMeshes) {
      model.add(MATERIALS[picture], $Mesh, matrix);
    }
  }
};
