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

# scale: ceiling.webp に対する拡大率
# keep: 横方向に使う割合。巫女の外側は半円壁に折れ曲がり、1 枚の写真では重ならないので切り落とす。
TARGETS = {
    "ceilingAdam": {"scale": 6, "keep": 1.0},
    "ceilingDeluge": {"scale": 4, "keep": 1.0},
    "ceilingLibyan": {"scale": 3, "keep": 0.74},
    "ceilingDelphic": {"scale": 3, "keep": 0.71},
}


def read(directory: Path, key: str) -> np.ndarray:
    path = next((p for p in directory.iterdir() if p.stem == key), None)
    if path is None:
        raise SystemExit(f"{key} の画像が {directory} にありません")
    return cv2.imread(str(path))


def gray(image: np.ndarray, tiles: int) -> np.ndarray:
    return cv2.createCLAHE(3, (tiles, tiles)).apply(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY))


def find_homography(image: np.ndarray, photo_features) -> np.ndarray:
    """場面の写真から天井写真への射影変換を、特徴点の対応から求める。"""
    sift = cv2.SIFT_create(20000, contrastThreshold=0.02)
    shrink = 1400 / max(image.shape[:2])
    small = cv2.resize(image, None, fx=shrink, fy=shrink, interpolation=cv2.INTER_AREA)
    points, features = sift.detectAndCompute(gray(small, 16), None)
    photo_points, photo_descriptors = photo_features
    pairs = cv2.BFMatcher().knnMatch(features, photo_descriptors, k=2)
    matches = [a for a, b in pairs if a.distance < 0.75 * b.distance]
    source = np.float32([points[m.queryIdx].pt for m in matches]) / shrink
    target = np.float32([photo_points[m.trainIdx].pt for m in matches])
    matrix, _ = cv2.findHomography(source, target, cv2.RANSAC, 6)
    return matrix


def make(key: str, image: np.ndarray, matrix: np.ndarray, photo: np.ndarray, ceiling: np.ndarray) -> str:
    scale, keep = TARGETS[key]["scale"], TARGETS[key]["keep"]
    h, w = image.shape[:2]
    corners = cv2.perspectiveTransform(np.float32([[[0, 0], [w, 0], [w, h], [0, h]]]), matrix)[0]
    x0, y0 = np.maximum(np.floor(corners.min(0)), 0).astype(int)
    x1, y1 = np.minimum(np.ceil(corners.max(0)), [WIDTH, HEIGHT]).astype(int)
    width, height = int((x1 - x0) * keep), int(y1 - y0)
    local = np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1.0]]) @ matrix
    # 巫女の写真は天井写真に対して横倒しなので、天井の横幅に当たる辺を選ぶ
    side = w if abs(local[0, 0]) > abs(local[1, 0]) else h

    def warp(zoom: float, flow: np.ndarray):
        size = (int(width * zoom), int(height * zoom))
        x, y = np.meshgrid((np.arange(size[0]) + 0.5) / zoom, (np.arange(size[1]) + 0.5) / zoom)
        shift = cv2.resize(flow, size, interpolation=cv2.INTER_CUBIC)
        at = np.stack([x + shift[..., 0], y + shift[..., 1]], -1).reshape(1, -1, 2).astype(np.float64)
        at = cv2.perspectiveTransform(at, np.linalg.inv(local)).reshape(size[1], size[0], 2)
        # 縮めすぎてざらつかないよう、先に元画像を小さくしておく
        ratio = float(min(1, 1.15 * zoom * width / side))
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
        step = solver.calc(reference, gray(warped, 8), None)
        step[inside < 0.99] = 0
        flow = flow + cv2.GaussianBlur(cv2.medianBlur(step, 5), (0, 0), blur)

    result, inside = warp(scale, flow)
    result = result.astype(np.float32)
    size = (result.shape[1], result.shape[0])
    base = cv2.resize(ceiling[y0 : y0 + height, x0 : x0 + width], size, interpolation=cv2.INTER_CUBIC)

    # 大まかな色は天井写真に合わせ、細部だけを場面の写真から取る
    def low(picture: np.ndarray) -> np.ndarray:
        small = cv2.resize(picture, (width // 2, height // 2), interpolation=cv2.INTER_AREA)
        return cv2.resize(cv2.GaussianBlur(small, (0, 0), 18), size, interpolation=cv2.INTER_CUBIC)

    result = np.clip(result * np.clip((low(base) + 6) / (low(result) + 6), 0.4, 2.4), 0, 255)

    # 縁は天井写真へなめらかにつなぐ
    solid = np.pad((inside > 0.99).astype(np.uint8)[2:-2, 2:-2], 3)
    distance = cv2.distanceTransform(solid, cv2.DIST_L2, 5)[1:-1, 1:-1] / scale
    blend = np.clip((distance - 3) / 14, 0, 1)[..., None]
    blend = blend * blend * (3 - 2 * blend)
    result = base * (1 - blend) + result * blend
    path = str(OUTPUT / f"{key}.webp")
    cv2.imwrite(path, result.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    return f"{key}: x={x0} y={y0} width={width} height={height}"


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    directory = Path(sys.argv[1])
    names = sys.argv[2:] or list(TARGETS)
    size = (WIDTH, HEIGHT)
    photo = cv2.resize(read(directory, "ceiling"), size, interpolation=cv2.INTER_CUBIC)
    ceiling = cv2.imread(str(OUTPUT / "ceiling.webp")).astype(np.float32)
    features = cv2.SIFT_create(20000, contrastThreshold=0.02).detectAndCompute(gray(photo, 16), None)

    def job(key: str) -> str:
        image = read(directory, key)
        return make(key, image, find_homography(image, features), photo, ceiling)

    with ThreadPoolExecutor(4) as pool:
        for line in pool.map(job, names):
            print(line)


if __name__ == "__main__":
    main()
