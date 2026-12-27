"""天井の場面ごとの高解像度画像を、天井全体の写真（ceiling.webp）に重なるように作る。

使い方:
  1. src/games/sistine/credits.ts の ceiling と ceilingAdam などの画像を、原寸で保存する（ファイル名は <key>.<拡張子>）
  2. ceiling.webp を先に作っておく（tools/sistineTextures.ts）
  3. uv run --with opencv-python-headless --with numpy tools/sistineCloseUps.py <画像のディレクトリ> [名前...]

出力は public/sistine/<名前>.webp。表示された位置と大きさを、src/games/sistine/paintings.ts の CLOSE_UPS に書く。
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

OUTPUT = Path("public/sistine")
WIDTH, HEIGHT = 3532, 8000

# scale: ceiling.webp に対する拡大率。元画像の細かさ（実行すると表示される）を超えないようにする。
# box: ceiling.webp の中で使う範囲（左, 上, 右, 下）。sheet.ts が切り出す範囲に、縁をつなぐ余白を足したもの。
#      巫女と預言者の外側は半円壁に折れ曲がり、1 枚の写真では重ならないので切り落とす。
#      隣の場面と縁で重なってもよい（引き寄せた場面の画像が上になる）。
# tone: 大まかな色を天井写真に合わせるときの、ぼかしの大きさ（省くと 18）。小さいほど細かい所まで天井写真の色になる。
#       修復前の写真や、反射や影が写り込んだ写真では小さくする。指定すると、細部の明暗差も天井写真にそろえる。
# hide: 影の写り込みなどで使えず、天井写真のままにする範囲（ceiling.webp の中で、左, 上, 右, 下）。
TARGETS = {
    "ceilingAdam": {"scale": 6, "box": (1210, 4245, 2350, 4820)},
    "ceilingDeluge": {"scale": 3.4, "box": (1100, 1690, 2430, 2480)},
    "ceilingLibyan": {"scale": 3, "box": (2230, 5920, 3125, 7140)},
    "ceilingDelphic": {"scale": 3, "box": (2180, 640, 2993, 1830)},
    "ceilingNoah": {"scale": 2.5, "box": (1435, 1250, 2011, 1660)},
    "ceilingSacrifice": {"scale": 2, "box": (1455, 2482, 2060, 2885)},
    "ceilingFall": {"scale": 3, "box": (1205, 2985, 2315, 3565)},
    "ceilingEve": {"scale": 2, "box": (1498, 3712, 2060, 4095)},
    "ceilingWaters": {"scale": 3, "box": (1540, 4940, 2030, 5205), "tone": 4, "hide": (1925, 5140, 2030, 5205)},
    "ceilingSun": {"scale": 3, "box": (1215, 5438, 2390, 6020)},
    "ceilingLight": {"scale": 2.5, "box": (1528, 6093, 2122, 6497), "tone": 5},
    "ceilingJeremiah": {"scale": 2, "box": (420, 5995, 1353, 7042)},
    "ceilingPersian": {"scale": 2.5, "box": (420, 4758, 1337, 5676), "tone": 5},
    "ceilingEzekiel": {"scale": 2.5, "box": (420, 3488, 1318, 4350)},
    "ceilingErythraean": {"scale": 2.5, "box": (420, 2155, 1305, 3065), "tone": 5},
    "ceilingJoel": {"scale": 2.5, "box": (420, 820, 1303, 1835), "tone": 5},
    "ceilingDaniel": {"scale": 2.5, "box": (2253, 4757, 3125, 5670), "tone": 5},
    "ceilingCumaean": {"scale": 1.5, "box": (2212, 3490, 3125, 4341)},
    "ceilingIsaiah": {"scale": 2.5, "box": (2196, 2130, 3125, 3035), "tone": 5},
    "ceilingJonah": {"scale": 2.5, "box": (1393, 6754, 2224, 7979), "tone": 5},
    "ceilingZechariah": {"scale": 2.5, "box": (1332, 123, 2145, 1033), "tone": 5},
}


def read(directory: Path, key: str) -> np.ndarray:
    path = next((p for p in directory.iterdir() if p.stem == key), None)
    if path is None:
        raise SystemExit(f"{key} の画像が {directory} にありません")
    return cv2.imread(str(path))


def gray(image: np.ndarray, tiles: int) -> np.ndarray:
    return cv2.createCLAHE(3, (tiles, tiles)).apply(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY))


def find_homography(key: str, image: np.ndarray, photo: np.ndarray) -> np.ndarray:
    """場面の写真から天井写真への射影変換を、特徴点の対応から求める。"""
    # 似た絵柄の多い天井なので、その場面の周りだけと照合する
    x0, y0, x1, y1 = TARGETS[key]["box"]
    left, top = max(0, x0 - 400), max(0, y0 - 400)
    sift = cv2.SIFT_create(9000, contrastThreshold=0.01)
    nearby = photo[top : min(HEIGHT, y1 + 400), left : min(WIDTH, x1 + 400)]
    photo_points, photo_descriptors = sift.detectAndCompute(gray(nearby, 8), None)
    # 写真の傷み方や細かさによって合いやすい縮尺が違うので、いくつか試して対応の多いものを採る
    matrix, count = np.eye(3), 0
    for longest in (700, 1000, 1400):
        shrink = min(1, longest / max(image.shape[:2]))
        small = cv2.resize(image, None, fx=shrink, fy=shrink, interpolation=cv2.INTER_AREA)
        points, features = sift.detectAndCompute(gray(small, 8), None)
        pairs = cv2.BFMatcher().knnMatch(features, photo_descriptors, k=2)
        matches = [a for a, b in pairs if a.distance < 0.78 * b.distance]
        if len(matches) < 4:
            continue
        source = np.float32([points[m.queryIdx].pt for m in matches]) / shrink
        target = np.float32([photo_points[m.trainIdx].pt for m in matches]) + np.float32([left, top])
        found, inliers = cv2.findHomography(source, target, cv2.USAC_MAGSAC, 8, maxIters=20000, confidence=0.9999)
        if found is not None and int(inliers.sum()) > count:
            matrix, count = found, int(inliers.sum())
    # 対応が少ないと、でたらめな位置に重なっても気づけない
    if count < 20:
        raise SystemExit(f"{key}: 天井写真と対応する点が {count} 個しかなく、位置を決められません")
    print(f"{key}: 対応した点 {count}", flush=True)
    return matrix


def make(key: str, image: np.ndarray, matrix: np.ndarray, photo: np.ndarray, ceiling: np.ndarray) -> str:
    scale, box = TARGETS[key]["scale"], TARGETS[key]["box"]
    tone, is_rough = TARGETS[key].get("tone", 18), "tone" in TARGETS[key]
    h, w = image.shape[:2]
    corners = cv2.perspectiveTransform(np.float32([[[0, 0], [w, 0], [w, h], [0, h]]]), matrix)[0]
    x0, y0 = np.maximum(np.floor(corners.min(0)), box[:2]).astype(int)
    x1, y1 = np.minimum(np.ceil(corners.max(0)), box[2:]).astype(int)
    width, height = int(x1 - x0), int(y1 - y0)
    local = np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1.0]]) @ matrix
    # 元画像の細かさ（ceiling.webp の 1px に当たる画素数）。範囲の中央で測る。
    middle = np.float64([[[width / 2, height / 2], [width / 2 + 1, height / 2], [width / 2, height / 2 + 1]]])
    a, b, c = cv2.perspectiveTransform(middle, np.linalg.inv(local))[0]
    density = float(np.sqrt(abs((b - a)[0] * (c - a)[1] - (b - a)[1] * (c - a)[0])))

    def warp(zoom: float, flow: np.ndarray):
        size = (int(width * zoom), int(height * zoom))
        x, y = np.meshgrid((np.arange(size[0]) + 0.5) / zoom, (np.arange(size[1]) + 0.5) / zoom)
        shift = cv2.resize(flow, size, interpolation=cv2.INTER_CUBIC)
        at = np.stack([x + shift[..., 0], y + shift[..., 1]], -1).reshape(1, -1, 2).astype(np.float64)
        at = cv2.perspectiveTransform(at, np.linalg.inv(local)).reshape(size[1], size[0], 2)
        # 縮めすぎてざらつかないよう、先に元画像を小さくしておく
        ratio = float(min(1, 1.15 * zoom / density))
        source = cv2.resize(image, None, fx=ratio, fy=ratio, interpolation=cv2.INTER_AREA) if ratio < 1 else image
        at = (at * ratio).astype(np.float32)
        inside = cv2.remap(np.ones(source.shape[:2], np.float32), at, None, cv2.INTER_LINEAR, borderValue=0)
        return cv2.remap(source, at - 0.5, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), inside

    # 射影変換で残る曲面の分のずれを、オプティカルフローで打ち消す
    reference = gray(photo[y0 : y0 + height, x0 : x0 + width], 8)
    solver = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    solver.setVariationalRefinementAlpha(40)
    flow = np.zeros((height, width, 2), np.float32)
    for blur in (14, 14, 9):
        warped, inside = warp(1, flow)
        moved = gray(warped, 8)
        step = solver.calc(reference, moved, None)
        step[inside < 0.99] = 0
        step = cv2.medianBlur(step, 5)
        if not is_rough:
            flow = flow + cv2.GaussianBlur(step, (0, 0), blur)
            continue
        # 無地の壁などは手がかりがなく、でたらめなずれが出る。両方の写真で模様がはっきりした所のずれを、周りへ広げる。
        weight = np.minimum(*(cv2.cornerMinEigenVal(cv2.GaussianBlur(x, (0, 0), 1.5), 9) for x in (reference, moved)))
        weight = (weight / weight.mean()).clip(0, 4) + 0.02
        weight[inside < 0.99] = 1e-4
        spread = cv2.GaussianBlur(weight, (0, 0), blur * 1.6)[..., None]
        flow = flow + cv2.GaussianBlur(step * weight[..., None], (0, 0), blur * 1.6) / spread

    result, inside = warp(scale, flow)
    result = result.astype(np.float32)
    size = (result.shape[1], result.shape[0])
    base = cv2.resize(ceiling[y0 : y0 + height, x0 : x0 + width], size, interpolation=cv2.INTER_CUBIC)

    # 大まかな色は天井写真に合わせ、細部だけを場面の写真から取る
    def low(picture: np.ndarray) -> np.ndarray:
        small = cv2.resize(picture, (width // 2, height // 2), interpolation=cv2.INTER_AREA)
        return cv2.resize(cv2.GaussianBlur(small, (0, 0), tone), size, interpolation=cv2.INTER_CUBIC)

    base_low = low(base)
    result = np.clip(result * np.clip((base_low + 6) / (low(result) + 6), 0.4, 2.4), 0, 255)
    if is_rough:
        # 傷みや撮り方でどぎつくなった細部を、天井写真でも見える大きさの明暗差を物差しにして弱める
        def contrast(picture: np.ndarray) -> np.ndarray:
            small = cv2.resize(picture - base_low, (width // 2, height // 2), interpolation=cv2.INTER_AREA).mean(2)
            return np.sqrt(cv2.GaussianBlur(small**2, (0, 0), 14)) + 1

        ratio = np.clip(contrast(base) / contrast(result), 0.3, 1.15)
        result = base_low + (result - base_low) * cv2.resize(ratio, size, interpolation=cv2.INTER_LINEAR)[..., None]

    # 縁は天井写真へなめらかにつなぐ
    usable = (inside > 0.99).astype(np.uint8)
    if "hide" in TARGETS[key]:
        left, top, right, bottom = (np.maximum(0, np.array(TARGETS[key]["hide"]) - [x0, y0, x0, y0]) * scale).astype(int)
        usable[top:bottom, left:right] = 0
    solid = np.pad(usable[2:-2, 2:-2], 3)
    distance = cv2.distanceTransform(solid, cv2.DIST_L2, 5)[1:-1, 1:-1] / scale
    blend = np.clip((distance - 3) / 14, 0, 1)[..., None]
    blend = blend * blend * (3 - 2 * blend)
    if is_rough:
        # それでも絵が大きくゆがんだ所は、天井写真のままにする
        slopes = [cv2.Sobel(flow[..., i], cv2.CV_32F, 1 - j, j, ksize=3) / 8 for i in (0, 1) for j in (0, 1)]
        bend = cv2.GaussianBlur(np.max(np.abs(slopes), 0), (0, 0), 6)
        blend = blend * np.clip((0.3 - cv2.resize(bend, size)) / 0.12, 0, 1)[..., None]
    result = base * (1 - blend) + result * blend
    path = str(OUTPUT / f"{key}.webp")
    cv2.imwrite(path, result.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    return f"{key}: x={x0} y={y0} width={width} height={height}（元画像の細かさ {density:.2f}）"


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    directory = Path(sys.argv[1])
    names = sys.argv[2:] or list(TARGETS)
    size = (WIDTH, HEIGHT)
    photo = cv2.resize(read(directory, "ceiling"), size, interpolation=cv2.INTER_CUBIC)
    ceiling = cv2.imread(str(OUTPUT / "ceiling.webp")).astype(np.float32)

    def job(key: str) -> str:
        image = read(directory, key)
        return make(key, image, find_homography(key, image, photo), photo, ceiling)

    with ThreadPoolExecutor(4) as pool:
        for line in pool.map(job, names):
            print(line)


if __name__ == "__main__":
    main()
