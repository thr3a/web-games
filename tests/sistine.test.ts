import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildChapel, chapelMeshes, SCREEN, STAIRS } from '../src/games/sistine/chapel';
import { CLOSE_UP_SLOTS } from '../src/games/sistine/detail';
import { HALF_LENGTH, HALF_WIDTH, SPRING_Y } from '../src/games/sistine/dims';
import {
  applyPose,
  createWalker,
  isBlocked,
  stepWalker,
  turn,
  WALK,
  type WalkInput
} from '../src/games/sistine/movement';
import { CLOSE_UPS, overlappingCloseUps } from '../src/games/sistine/paintings';
import { cutSheet } from '../src/games/sistine/sheet';
import { SURFACES } from '../src/games/sistine/surfaces';
import { barrelHeight, CORNER_WEBS, SIDE_WEBS } from '../src/games/sistine/vault';

const STILL: WalkInput = { forward: 0, right: 0, lookYaw: 0, lookPitch: 0 };
const walk = (walker: ReturnType<typeof createWalker>, input: Partial<WalkInput>, seconds: number, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) stepWalker(walker, { ...STILL, ...input }, dt);
};

describe('歩行', () => {
  it('W で向いている方（祭壇側の -z）へ進む', () => {
    const walker = createWalker();
    const { x, z } = walker;
    walk(walker, { forward: 1 }, 1);
    expect(walker.z).toBeLessThan(z - 1);
    expect(walker.x).toBeCloseTo(x);
  });

  it('D で右（+x）へ、左を向くと W で -x へ進む', () => {
    const right = createWalker();
    walk(right, { right: 1 }, 1);
    expect(right.x).toBeGreaterThan(1);
    const left = createWalker();
    turn(left, Math.PI / 2, 0);
    walk(left, { forward: 1 }, 1);
    expect(left.x).toBeLessThan(-1);
  });

  it('斜めに歩いても速くならない', () => {
    const walker = createWalker();
    walk(walker, { forward: 1, right: 1 }, 1.5);
    expect(Math.hypot(walker.velocityX, walker.velocityZ)).toBeCloseTo(WALK.speed, 2);
  });

  it('真上・真下を越えて回らない', () => {
    const walker = createWalker();
    turn(walker, 0, 10);
    expect(walker.pitch).toBeCloseTo(WALK.maxPitch);
    turn(walker, 0, -20);
    expect(walker.pitch).toBeCloseTo(-WALK.maxPitch);
  });

  it('不正な pose は無視する', () => {
    const walker = createWalker();
    applyPose(walker, '?pose=1,a,2,3');
    expect(walker).toEqual(createWalker());
  });
});

describe('衝突', () => {
  it('どの向きに歩いても、室外や障害物の中へ入らない', () => {
    for (let i = 0; i < 24; i++) {
      const walker = createWalker();
      turn(walker, (i / 24) * Math.PI * 2, 0);
      // 処理落ちで 1 コマが長くなった場合も含める
      walk(walker, { forward: 1 }, 14, i % 2 === 0 ? 1 / 60 : 0.1);
      expect(isBlocked(walker.x, walker.z)).toBe(false);
      expect(walker.z).toBeGreaterThan(STAIRS.front);
      expect(Math.abs(walker.x)).toBeLessThan(HALF_WIDTH);
    }
  });

  it('仕切りは中央の出入口だけ通れる', () => {
    const center = createWalker();
    turn(center, Math.PI, 0);
    walk(center, { forward: 1 }, 5);
    expect(center.z).toBeGreaterThan(SCREEN.z + 1);
    const side = createWalker();
    side.x = 3;
    turn(side, Math.PI, 0);
    walk(side, { forward: 1 }, 5);
    expect(side.z).toBeLessThan(SCREEN.z);
  });
});

describe('形状', () => {
  const chapel = buildChapel();
  const meshes = chapelMeshes(chapel);

  it('毎回同じ結果になる（ライトマップとずれないため）', () => {
    expect(chapelMeshes(buildChapel())).toEqual(meshes);
  });

  it('頂点に不正な値がなく、材質がすべて定義されている', () => {
    for (const mesh of meshes) {
      expect(SURFACES[mesh.material], mesh.material).toBeDefined();
      for (const values of [mesh.positions, mesh.normals, mesh.uvs]) expect(values.every(Number.isFinite)).toBe(true);
      expect(mesh.lightUvs.every((value) => value > 0 && value < 1)).toBe(true);
    }
  });

  it('ライトマップの矩形が重ならない', () => {
    const { width, height } = chapel.atlas;
    const used = new Uint8Array(width * height);
    let overlaps = 0;
    for (const { rect } of chapel.patches) {
      for (let y = rect.y; y < rect.y + rect.height; y++) {
        for (let x = rect.x; x < rect.x + rect.width; x++) overlaps += used[y * width + x]++ > 0 ? 1 : 0;
      }
    }
    expect(overlaps).toBe(0);
  });

  it('面が室内を向いている', () => {
    const meanNormal = (material: string) => {
      const mesh = meshes.find((item) => item.material === material);
      const sum = [0, 0, 0];
      mesh?.normals.forEach((value, i) => {
        sum[i % 3] += value;
      });
      return sum;
    };
    expect(meanNormal('floor')[1]).toBeGreaterThan(0);
    expect(meanNormal('ceiling')[1]).toBeLessThan(0);
    expect(meanNormal('judgment')[2]).toBeGreaterThan(0);
    expect(meanNormal('mosesEgypt')[0]).toBeGreaterThan(0);
    expect(meanNormal('baptism')[0]).toBeLessThan(0);
    expect(meanNormal('resurrection')[2]).toBeLessThan(0);
  });

  it('食い込んだ曲面が主ヴォールトと辺で一致し、隙間ができない', () => {
    for (const web of SIDE_WEBS) {
      for (const t of [0.1, 0.5, 0.9]) {
        const x = web.a[0] + (web.tip[0] - web.a[0]) * t;
        const z = web.a[1] + (web.tip[1] - web.a[1]) * t;
        expect(web.height(x, z)).toBeCloseTo(barrelHeight(x, z), 3);
      }
    }
    for (const web of CORNER_WEBS) expect(web.height(HALF_WIDTH, HALF_LENGTH)).toBeGreaterThanOrEqual(SPRING_Y - 0.01);
  });
});

describe('天井の高解像度画像', () => {
  const ceiling = chapelMeshes(buildChapel()).find((item) => item.material === 'ceiling');
  if (!ceiling) throw new Error('天井がありません');
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(ceiling.positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(ceiling.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(ceiling.indices, 1));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  // 床から真上を見てクリックしたときに引き寄せる絵
  const pullAt = (x: number, z: number) => {
    const found = new THREE.Raycaster(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, 1, 0)).intersectObject(mesh)[0];
    if (!found?.face || !found.uv) return null;
    const { point, uv } = found;
    const sheet = cutSheet({ point, normal: found.face.normal, mesh, material: 'ceiling', uv });
    return overlappingCloseUps(sheet.uv.filter((_, i) => sheet.solid[i >> 1] === 1));
  };

  it('どこを引き寄せても、重なる場面が枠に収まる', () => {
    for (let z = -19; z <= 19; z += 1.5) {
      for (let x = -5.5; x <= 5.5; x += 1.1) {
        expect(pullAt(x, z)?.length ?? 0, `x=${x} z=${z}`).toBeLessThanOrEqual(CLOSE_UP_SLOTS);
      }
    }
  }, 20_000);

  it.each([
    ['ceilingNoah', 0, 13.5],
    ['ceilingDeluge', 0, 10],
    ['ceilingSacrifice', 0, 6.6],
    ['ceilingFall', 0, 3.5],
    ['ceilingEve', 0, 0],
    ['ceilingAdam', 0, -3.3],
    ['ceilingWaters', 0, -6.4],
    ['ceilingSun', 0, -9.7],
    ['ceilingLight', 0, -13.1],
    ['ceilingJeremiah', -4.3, -13.2],
    ['ceilingPersian', -4.3, -6.4],
    ['ceilingEzekiel', -4.3, 0.4],
    ['ceilingErythraean', -4.3, 7.2],
    ['ceilingJoel', -4.3, 14],
    ['ceilingLibyan', 4.3, -13.2],
    ['ceilingDaniel', 4.3, -6.4],
    ['ceilingCumaean', 4.3, 0.4],
    ['ceilingIsaiah', 4.3, 7.2],
    ['ceilingDelphic', 4.3, 14],
    ['ceilingJonah', 0.3, -17.5],
    ['ceilingZechariah', 0.3, 17.5]
  ])('%s を引き寄せると、その画像が使われる', (file, x, z) => {
    expect(pullAt(x, z)?.at(0)?.file).toBe(file);
  });
});
