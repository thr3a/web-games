import type { Group, Object3D } from 'three';
import {
  attach,
  attachLegs,
  type Cast,
  createJoint,
  createPuppet,
  fromArt,
  gallop,
  type Puppet,
  type Triple
} from '../puppets';
import { curve } from '../shapes';

/** 左右の翼。左は右を鏡に映したもの。内側と外側の2枚で、しなりを見せる */
const attachWings = (
  puppet: Puppet,
  [x, y, z]: Triple,
  inner: readonly string[],
  outer: readonly string[],
  layers: number
) =>
  [1, -1].map((side) => {
    const shoulder = createJoint(puppet.root, [side * x, y, z]);
    shoulder.scale.x = side;
    const near = attach(puppet, shoulder, [0, 0, 0], fromArt(inner, layers), [0, 1]);
    const far = attach(puppet, near, [inner[0].length, 0, 0], fromArt(outer, layers), [0, 1]);
    return { near, far };
  });

const OWL_HEAD = [
  'bb.........bb',
  'bbb.......bbb',
  'bbbbbbbbbbbbb',
  'bccccbbbccccb',
  'bcyyycbcyyycb',
  'bcy.ycbcy.ycb',
  'bcyyycocyyycb',
  'bbccccoccccbb',
  '.bbbbbbbbbbb.'
];
const OWL_BODY = [
  '.bbbbbbbbbbb.',
  'bbbcccccccbbb',
  'bbcccccccccbb',
  'bbcbccbccbcbb',
  'bbcccccccccbb',
  'bbccbcccbccbb',
  'bbcccccccccbb',
  'bbcbccbccbcbb',
  '.bbcccccccbb.',
  '..bbbbbbbbb..',
  '...oo...oo...'
];
const OWL_INNER = ['bbbbbbb', 'bbbbbbb', 'bcbcbcb', 'ccccccc', 'bcbcbcb', 'ccccccc', '.bcbcbc', '..c.c.c'];
const OWL_OUTER = ['bbbbbb.', 'bbbbbbb', 'cbcbcbb', 'ccccccc', 'cbcbcb.', 'ccccc..', 'cbcb...', 'c.c....'];

export const createOwl = (): Cast => {
  const puppet = createPuppet();
  const { root } = puppet;
  attach(puppet, root, [0, 0, 0], fromArt(OWL_BODY, 3, 'b'), [6, 5]);
  const head = attach(puppet, root, [0, 6, 0.5], fromArt(OWL_HEAD, 3, 'b'), [6, 8]);
  const wings = attachWings(puppet, [7, 3, -0.5], OWL_INNER, OWL_OUTER, 2);
  return {
    puppets: [puppet],
    pose: (time) => {
      const beat = time * 2.4;
      root.position.y = -Math.sin(beat) * 0.7;
      for (const { near, far } of wings) {
        near.rotation.z = 0.12 + 0.5 * Math.sin(beat);
        far.rotation.z = 0.5 * Math.sin(beat - 0.9);
      }
      // ときどき、左右に首をかしげる
      head.rotation.z = curve(
        [
          [1.5, 0],
          [2.1, 0.38],
          [4, 0.38],
          [4.6, 0],
          [6.5, 0],
          [7.1, -0.38],
          [9, -0.38],
          [9.6, 0]
        ],
        time % 10
      );
    }
  };
};

const PHOENIX_HEAD = ['g.g.g', '.ggg.', 'rrrrr', 'rwrwr', 'rrgrr', 'rrgrr'];
const PHOENIX_BODY = [
  '.rrrrr.',
  'rrrorrr',
  'rrooorr',
  'roogoor',
  'roogoor',
  'rogggor',
  'rogggor',
  '.ogggo.',
  '.ogggo.',
  '..ggg..'
];
const PHOENIX_INNER = [
  'rrrrrrrrr',
  'rrrrrrrrr',
  'ooooooooo',
  'ogogogogo',
  'ggggggggg',
  'g.ggg.ggg',
  '.g.g.g.g.',
  '.g.g.g.g.',
  '...g.g.g.'
];
const PHOENIX_OUTER = [
  'rrrrrrrr.',
  'rrrrrrrrr',
  'ooooooooo',
  'ogogogogo',
  'ggggggggg',
  'g.g.g.g.g',
  'g.g.g.g..',
  'g.g.g....',
  'g.g......'
];
const TAIL_FEATHER = ['rr', 'oo', 'gg'];
const TAIL_EYE = ['.gg.', 'gqqg', 'gqqg', '.gg.'];
const TAIL_LENGTH = 5;

export const createPhoenix = (): Cast => {
  const puppet = createPuppet();
  const { root } = puppet;
  attach(puppet, root, [0, 0, 0], fromArt(PHOENIX_BODY, 3), [3, 4]);
  const head = attach(puppet, root, [0, 5, 0], fromArt(PHOENIX_HEAD, 3, 'r'), [2, 5]);
  const wings = attachWings(puppet, [4, 3, 0], PHOENIX_INNER, PHOENIX_OUTER, 2);
  const tails = [-2, -1, 0, 1, 2].map((fan) => {
    const links: Group[] = [];
    let parent: Object3D = root;
    for (let i = 0; i < TAIL_LENGTH; i++) {
      const at: Triple = i === 0 ? [fan * 0.8, -6, 0] : [0, -3, 0];
      const link = attach(puppet, parent, at, fromArt(TAIL_FEATHER, 1), [0.5, 0]);
      links.push(link);
      parent = link;
    }
    links.push(attach(puppet, parent, [0, -3, 0], fromArt(TAIL_EYE, 1), [1.5, 0]));
    return { fan, links };
  });
  return {
    puppets: [puppet],
    pose: (time) => {
      const beat = time * 2;
      root.position.y = -Math.sin(beat) * 0.8;
      head.rotation.z = 0.08 * Math.sin(time * 0.9);
      for (const { near, far } of wings) {
        near.rotation.z = 0.32 + 0.42 * Math.sin(beat);
        far.rotation.z = 0.15 + 0.45 * Math.sin(beat - 0.9);
      }
      // 尾羽は、付け根の揺れが遅れて先へ伝わる
      for (const { fan, links } of tails) {
        links.forEach((link, i) => {
          const lag = beat - i * 0.8 + fan * 0.5;
          link.rotation.z = (i === 0 ? fan * 0.3 : 0) + 0.17 * Math.sin(lag);
          link.rotation.x = 0.12 * Math.cos(lag);
        });
      }
    }
  };
};

const HORSE_BODY = [
  'wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwww',
  'iwwwwwwwwwwwwwi',
  '.iiiiiiiiiiiii.'
];
const HORSE_NECK = ['iiwww', 'iiwww', 'iiwww', 'iiwww', 'iiwww', 'iiwww', 'iiwww'];
const HORSE_HEAD = ['i.w....', 'iwwww..', 'wwwewww', 'wwwwwww', '.wwwww.'];
const HORSE_TAIL = ['iii', 'iii'];
const HORSE_WING = [
  'ww..........',
  'wwww........',
  'iwwwww......',
  '.iwwwwww....',
  '.iiwwwwwww..',
  '..iiwwwwwwww',
  '...iiwwwwwww',
  '....iiwwwwww',
  '......iiwwww',
  '........wwww'
];

export const createPegasus = (): Cast => {
  const puppet = createPuppet();
  const { root } = puppet;
  const body = attach(puppet, root, [0, 0, 0], fromArt(HORSE_BODY, 5), [7, 3]);
  const neck = attach(puppet, body, [6, 3, 0], fromArt(HORSE_NECK, 3), [2, 6]);
  const head = attach(puppet, neck, [0, 7, 0], fromArt(HORSE_HEAD, 3), [1, 3]);
  const legs = attachLegs(
    puppet,
    body,
    { front: 5.5, hind: -5.5, y: -3, z: 1.5 },
    ['ww', 'ww', 'ww', 'ww', 'ww'],
    ['ww', 'ww', 'ww', 'ii', 'gg'],
    2
  );
  const tail: Group[] = [];
  let parent: Object3D = body;
  for (let i = 0; i < 4; i++) {
    const link = attach(puppet, parent, i === 0 ? [-8, 2, 0] : [-3, 0, 0], fromArt(HORSE_TAIL, 2), [2, 0]);
    tail.push(link);
    parent = link;
  }
  const wings = [1, -1].map((side) => ({
    side,
    wing: attach(puppet, body, [1, 4, side * 2.5], fromArt(HORSE_WING, 2), [10, 9])
  }));
  return {
    puppets: [puppet],
    pose: (time) => {
      const beat = time * 5;
      gallop(legs, beat);
      root.position.y = 0.6 * Math.sin(beat);
      body.rotation.z = 0.08 + 0.05 * Math.cos(beat);
      neck.rotation.z = -0.5 + 0.07 * Math.sin(beat);
      head.rotation.z = 0.12;
      tail.forEach((link, i) => {
        link.rotation.z = (i === 0 ? 0.1 : 0.16) + 0.16 * Math.sin(beat * 0.6 - i * 0.8);
      });
      for (const { side, wing } of wings) wing.rotation.x = side * (0.6 + 0.5 * Math.sin(time * 2.6));
    }
  };
};
