#!/usr/bin/env python3
"""투명 배경 일러스트에서 HoloImage용 깊이 지도(*_depth.webp)를 만든다.

사용: python3 scripts/make_depth.py src/assets/images/icons/fds.webp [ba.webp ...]
결과: 같은 폴더에 <이름>_depth.webp (400px 폭, 흑백, 밝을수록 앞)
필요: pip install opencv-python-headless numpy
"""
import sys
from pathlib import Path

import cv2
import numpy as np


def depth_map(path: Path) -> np.ndarray:
    img = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if img is None or img.ndim != 3 or img.shape[2] != 4:
        raise SystemExit(f'{path}: 투명 배경(RGBA) 이미지가 아닙니다')
    h, w = img.shape[:2]
    alpha = img[:, :, 3].astype(np.float32) / 255.0
    mask = (alpha > 0.5).astype(np.uint8)
    dt = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    dome = np.sqrt(dt / max(dt.max(), 1e-6))                      # 윤곽 안쪽일수록 앞
    yy = np.repeat(np.linspace(0, 1, h, dtype=np.float32)[:, None], w, axis=1)  # 아래쪽일수록 앞
    lum = cv2.cvtColor(img[:, :, :3], cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
    depth = (0.55 * dome + 0.30 * yy + 0.15 * lum) * mask
    depth = cv2.GaussianBlur(depth, (0, 0), 6)
    depth = (depth - depth.min()) / max(depth.max() - depth.min(), 1e-6)
    out = (depth * 255).astype(np.uint8)
    return cv2.resize(out, (400, round(400 * h / w)), interpolation=cv2.INTER_AREA)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    for arg in sys.argv[1:]:
        src = Path(arg)
        dst = src.with_name(f'{src.stem}_depth.webp')
        cv2.imwrite(str(dst), depth_map(src), [cv2.IMWRITE_WEBP_QUALITY, 85])
        print(f'{dst} 생성')
