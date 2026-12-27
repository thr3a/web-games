// 最初の描画で固まらないように、シェーダーを先に作っておく。

import type { Material, Object3D, Scene, WebGLRenderer } from 'three';

// three.js が材質ごとに持つ、作成中のシェーダー。型定義が無いので使う分だけ書く
type Program = { isReady: () => boolean; getUniforms: () => unknown; usedTimes: number };

const isProgram = (value: unknown): value is Program =>
  typeof value === 'object' && value !== null && 'isReady' in value && 'getUniforms' in value && 'usedTimes' in value;

const programOf = (renderer: WebGLRenderer, material: Material) => {
  const properties: unknown = renderer.properties.get(material);
  if (typeof properties !== 'object' || properties === null || !('currentProgram' in properties)) return undefined;
  return isProgram(properties.currentProgram) ? properties.currentProgram : undefined;
};

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 10));

export type Collected = {
  // すべてのシェーダーができるまで待つ。待つ間は check を呼び、例外が出たらやめる
  compiled: (check: () => void) => Promise<void>;
  release: () => void;
};

/** draw が描こうとする物を、実際には描かずにシェーダーだけ作り始める。 */
export const collectPrograms = (renderer: WebGLRenderer, scene: Scene, draw: () => void): Collected => {
  const seen = new Set<string>();
  const programs = new Set<Program>();
  const renderBufferDirect = renderer.renderBufferDirect;
  renderer.renderBufferDirect = (camera, target, geometry, material, object) => {
    const isInstanced = 'isInstancedMesh' in object && 'instanceColor' in object;
    const key = [
      material.uuid,
      material.side,
      isInstanced && (object.instanceColor ? 'colored' : 'plain'),
      geometry.attributes.color?.itemSize,
      Object.keys(geometry.morphAttributes),
      !!geometry.attributes.tangent,
      !!renderer.getRenderTarget(),
      renderer.toneMapping,
      !!target
    ].join();
    if (seen.has(key)) return;
    seen.add(key);
    // 影武者を作って compile に渡す。子は除き、材質はいま描く物に差し替える
    const stand: Object3D = Object.create(object, { children: { value: [] }, material: { value: material } });
    // 画面全体を塗るだけの物は、シーンが無いまま呼ばれることがある
    renderer.compile(stand, camera, target ?? scene);
    const program = programOf(renderer, material);
    if (!program || programs.has(program)) return;
    programs.add(program);
    program.usedTimes++;
  };
  try {
    draw();
  } finally {
    renderer.renderBufferDirect = renderBufferDirect;
  }
  return {
    compiled: async (check) => {
      for (const program of programs) {
        while (!program.isReady()) {
          await pause();
          check();
        }
      }
      for (const program of programs) program.getUniforms();
    },
    release: () => {
      for (const program of programs) program.usedTimes--;
    }
  };
};

/** ここまでに頼んだ描画を GPU が終えるまで待つ。 */
export const waitForGpu = async (renderer: WebGLRenderer, check: () => void) => {
  const gl = renderer.getContext();
  if (!(gl instanceof WebGL2RenderingContext)) return;
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) return;
  gl.flush();
  while (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) {
    await pause();
    check();
  }
  gl.deleteSync(sync);
};
