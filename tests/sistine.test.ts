import { describe, expect, it } from 'vitest';
import { buildChapel, chapelMeshes, SCREEN, STAIRS } from '../src/games/sistine/chapel';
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
