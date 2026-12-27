// 部位ごとの組み立てをまとめて、堂内全体を作る。

import { createModel } from './model';
import { buildAisles } from './parts/aisles';
import { buildAisleVaults } from './parts/aisleVaults';
import { buildAltar } from './parts/altar';
import { buildAmbo } from './parts/ambo';
import { buildAmbulatory } from './parts/ambulatory';
import { buildApse } from './parts/apse';
import { buildBenches } from './parts/benches';
import { buildBranches } from './parts/branches';
import { buildCanopy } from './parts/canopy';
import { buildChapels } from './parts/chapels';
import { buildClerestory } from './parts/clerestory';
import { buildColumns } from './parts/columns';
import { buildCrossing } from './parts/crossing';
import { buildCrucifix } from './parts/crucifix';
import { buildFloors } from './parts/floors';
import { buildGalleries } from './parts/galleries';
import { buildGlory } from './parts/glory';
import { buildKnots } from './parts/knots';
import { buildNativity } from './parts/nativity';
import { buildPassion } from './parts/passion';
import { buildPresbytery } from './parts/presbytery';
import { buildStalls } from './parts/stalls';
import { buildVaults } from './parts/vaults';
import type { Lighting } from './types';

// 組み立てる順番
const PARTS = [
  buildColumns,
  buildKnots,
  buildBranches,
  buildVaults,
  buildAisleVaults,
  buildClerestory,
  buildCrossing,
  buildAisles,
  buildGalleries,
  buildNativity,
  buildPassion,
  buildGlory,
  buildApse,
  buildAmbulatory,
  buildChapels,
  buildPresbytery,
  buildStalls,
  buildAltar,
  buildCrucifix,
  buildCanopy,
  buildAmbo,
  buildFloors,
  buildBenches
];

export const buildChurch = (lighting: Lighting, high: boolean) => {
  const model = createModel(lighting, high);
  for (const build of PARTS) build(model);
  return model.finish();
};
