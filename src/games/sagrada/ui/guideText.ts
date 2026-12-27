// ガイドに載せる文章と画像。

import type { ViewName } from '../sagrada';

export const CHURCH = { name: 'Basílica de la Sagrada Família', city: 'Barcelona, Spain' };

export const PAGE_TITLE = `${CHURCH.name} · Barcelona Interior & 3D Virtual Tour | OpenSpires`;

export const GUIDE = {
  intro: 'Explore the interior of Barcelona’s Sagrada Família.',
  architecture:
    'Face the altar and look to the right. Joan Vila-Grau’s windows on the Nativity side move from green toward blue as you walk toward the Glory entrance. Across the nave, yellows deepen into orange and red on the Passion side. Above the altar, a seven-sided canopy hangs under the branches of the columns.',
  scope:
    'This reconstruction follows the main floor, including the passage around the altar. The stained glass and sculpture are interpretations based on photographs. The crypt, museum and towers are outside the tour.'
};

export type GuideView = { view: ViewName; caption: string };

export const GUIDE_VIEWS: GuideView[] = [
  { view: 'Nave', caption: 'Branching columns along the central nave' },
  { view: 'Vault', caption: 'The vaults where the columns divide' },
  { view: 'Nativity', caption: 'Greens and blues on the Nativity side' },
  { view: 'Passion', caption: 'Warm glass on the Passion side' },
  { view: 'Altar', caption: 'The suspended canopy over the altar' }
];

export const guideImage = (view: ViewName) => `/sagrada/guide/${view.toLowerCase()}.webp`;

export const guideImageSizes = (view: ViewName) =>
  `/sagrada/guide/${view.toLowerCase()}-640.webp 640w, ${guideImage(view)} 1344w`;
