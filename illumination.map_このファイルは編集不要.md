
# イルミネーションの街 日本語名とファイル名の対応表

AIに指示するときは「日本語名」「ファイル名」「関数名・コンポーネント名」のどれで指定してもよい。

ファイル名は、断りがなければ `src/games/illumination/` の中にある。

## ページと画面

- ページ全体: `src/pages/Illumination.tsx` の `Illumination`
- 画面の見た目、左下などの操作説明: `src/pages/Illumination.css`（文言は `Illumination.tsx`）
- ページのURL `/illumination`: `src/App.tsx`
- ゲーム本体（主人公の移動、カメラ、描画ループ）: `game.ts` の `createGame`
- キーボード・マウス操作: `controls.ts` の `createControls`
- 夜空: `sky.ts` の `createSky`

## 街の設計

- 街の組み立て: `city.ts` の `createCity`
- 街の配置図（場所の範囲、座標、本数、人の通り道、開始地点）: `plan.ts` の `PLAN`
- 空中回廊の高さ: `plan.ts` の `DECK`
- 花の丘の起伏: `plan.ts` の `hill`
- 床の敷き方の場所ごとの違い: `city.ts` の `pavingAt`
- ガラス・金属への映り込みを撮る位置: `city.ts` の `PROBES`
- 追加する順番（通りのイルミネーション）: `illuminations.ts` の `addIlluminations`
- 追加する順番（大型の見どころ）: `wonders.ts` の `addWonders`

## 駅前・並木道

- 駅舎: `facades.ts` の `addStationHall`
- 金の並木道: `avenue.ts` の `addAvenue`
- 通りをまたぐ光のアーチ: `avenue.ts` の `addArch`
- 円すい形の置き型の木: `avenue.ts` の `addConeTree`
- ケヤキ（並木の木）: `keyaki.ts` の `addKeyaki`
- 並木の瞬き方: `keyaki.ts` の `calmBlink`
- 鉢植えの小さなモミの木: `illuminations.ts` の `addSmallTrees`
- 通りをまたぐ電球の列: `illuminations.ts` の `addGarlands`
- 空へ昇るランタンの群れ: `wonders.ts` の `addLanterns`
- 噴水のような光: `fountains.ts` の `addFountains`（1基分は `addFountain`）

## 駅前の通りの巨大な飾り

- 飾りのまとまり全体: `giants.ts` の `addGiants`
- 巨大なオーナメント（ガラス玉）: `giants.ts` の `addOrnaments`
- 巨大なキャンディケイン: `giants.ts` の `addCanes`
- 光の贈り物の箱: `giants.ts` の `addLightBoxes`

## 広場とツリー

- 広場全体: `square.ts` の `addSquare`
- 巨大なモミの木（大ツリー）: `square.ts` の `addGreatFir`
- ツリーから街灯へ渡した電球: `square.ts` の `addGarlands`
- 床の雪の結晶: `square.ts` の `addSnowCrystal`
- ツリーまわりの贈り物の箱: `square.ts` の `addGift`
- クリスマスマーケットの屋台: `market.ts` の `addMarket`
- 光のショー（開演の間隔、色の変化）: `show.ts` の `createShow`、`performChunk`
- ショー中の広場の明るさ: `show.ts` の `hushChunk`

## 空中回廊

- 回廊と階段全体: `bridges.ts` の `addBridges`
- 手すり: `bridges.ts` の `addRail`
- 回廊の縁のつらら明かり: `bridges.ts` の `addIcicles`
- 回廊の柱: `bridges.ts` の `addPillars`

## 青いトンネルと大藤棚

- 青いトンネル: `tunnel.ts` の `addTunnel`
- 大藤棚全体: `wisteria.ts` の `addWisteria`
- 藤の古木の幹: `wisteria.ts` の `addTrunk`
- 竹の棚と支柱: `wisteria.ts` の `addTrellis`
- 藤の花房: `wisteria.ts` の `addCluster`

## 川沿い

- 川沿い全体: `river.ts` の `addRiverside`
- 川の水: `river.ts` の `addWater`
- 川の水面の見た目: `water.ts` の `createWaterMaterial`
- 川の石の縁: `river.ts` の `addCurbs`
- 光の滝: `river.ts` の `addWaterfall`
- 光の桜並木: `river.ts` の `addBlossoms`

## 大聖堂

- 大聖堂への道全体: `cathedral.ts` の `addCathedral`
- くぐる光の門（アーチ）: `cathedral.ts` の `addGate`
- 突き当たりの薔薇窓の大聖堂: `cathedral.ts` の `addFacade`

## 花の丘

- 虹の花の丘全体（大樹、小道を含む）: `flowerHill.ts` の `addFlowerHill`
- 小道の形: `flowerHill.ts` の `traceTrail`
- 小道脇の草の葉: `flowerHill.ts` の `plantBlades`

## オーロラの雪原

- 雪原全体: `aurora.ts` の `addAurora`
- オーロラの幕: `aurora.ts` の `addCurtain`
- オーロラの幕の見た目: `veil.ts` の `createVeilMaterial`
- 光の鹿: `aurora.ts` の `addDeer`

## 建物

- 建物の敷地割りと配置: `buildings.ts` の `addBuildings`
- 遠景のビル群と赤い航空障害灯: `buildings.ts` の `addSkyline`
- 看板の文字: `signs.ts` の `createSignBoard`

### 並木道・駅前の旗艦店（`facades.ts`）

- 旗艦店全体: `addFlagship`
- 屋上: `addRooftop`
- 1階の店先: `addShopfront`
- 金属ルーバーのガラスの箱: `addFins`
- コンクリートの樹形の壁: `addBranching`
- 石の壁に細長い窓の店: `addMonolith`
- ずらして積んだガラスの箱: `addStack`
- ひし形格子のガラスの塔: `addDiamond`
- 青銅色の金属板の店: `addScreen`

### その他の街並み（`houses.ts`）

- 建物全体: `addHouse`
- 場所ごとの街並みの割り当て: `districtOf`
- 百貨店: `addDepartment`
- レンガのカフェ: `addCafe`
- 石造りの家: `addTownhouse`
- 町家: `addMachiya`
- 山小屋: `addLodge`
- 窓の少ない壁: `addPlainWall`
- アーチ窓の上部: `addArchHead`
- 桟のある窓: `addSash`
- リース: `addWreath`
- 軒先の電球: `addEaveLights`

## 人

- 主人公（コートとマフラーの女性）: `figures.ts` の `heroineParts`
- 通行人の見た目: `figures.ts` の `passerbyParts`
- 通行人の動き: `crowd.ts` の `createCrowd`

## 共通の部品（複数の場所に影響する）

- 電球1個: `world.ts` の `bulb`
- 足元を広く染める明かり: `world.ts` の `wash`
- 床に埋めた電球、直線の電球の列: `shapes.ts` の `floorBulb`、`row`
- 電球の描画、遠くの間引き: `bulbs.ts` の `createBulbBatch`
- 電球のにじみ: `materials.ts` の `createBulbMaterial`
- かすみ（霧）の色と濃さ: `materials.ts` の `FOG_COLOR`、`FOG_DENSITY`
- モミの木、頂の星、花壇: `fir.ts` の `addFir`、`addStar`、`addPlanter`
- 色の定義（金、白、青、ピンクなど）: `palette.ts`
- 床の敷設: `stage.ts` の `addGround`
- 床の見た目（磨いた石畳）: `surfaces.ts` の `createFloorMaterial`
- 石・木・金属の見た目: `surfaces.ts` の `createSurfaceMaterial`
- ガラスの見た目: `surfaces.ts` の `createGlassMaterial`
- 床の映り込み、ガラスの映り込み: `reflections.ts` の `createFloorReflection`、`createProbe`
- 電球の光が床や壁を照らす計算: `lightField.ts` の `createLightField`
- 箱・その他の形の土台: `boxes.ts`、`meshes.ts`
- 当たり判定と歩ける地形: `grid.ts`
- 乱数: `random.ts`

## 案を見比べるページ（本編とは別）

- ページ `/illumination-debug`: `src/pages/IlluminationDebug.tsx`
- 展示用の広場: `exhibits/exhibit.ts` の `createExhibitStage`
- 案の一覧: `exhibits/index.ts` の `EXHIBITS`
- 千本鳥居の坂: `exhibits/torii.ts`
- クラゲの海: `exhibits/jellyfish.ts`
- 天へ昇る龍: `exhibits/dragon.ts`
- 止まった花火: `exhibits/fireworks.ts`
- 孔雀の大扇: `exhibits/peacock.ts`
- 銀河の渦: `exhibits/galaxy.ts`
