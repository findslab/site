#!/usr/bin/env python3
"""배너·홈·연구 분야 그림에서 빨리 뜨는 파일을 만든다.

그림(.webp)을 바꾼 뒤 한 번 실행하면 된다:  python3 scripts/make_images.py
  banner/이름.webp      → 이름-2560.avif, 이름-1600.avif   (태블릿·PC)
  banner/이름-m.webp    → 이름-m-1100.avif, 이름-m-750.avif (모바일)
  hero/1~3.webp, icons/{fds,ba,dim}.webp → 이름.avif
  hero/4.webp           → 4-2560.avif, 4-1280.avif
  location/1.webp       → 1.avif (카드 뒤에 아주 옅게 깔리는 그림이라 폭 900으로 줄인다)
  bannerBlur.json       → 그림이 뜨기 전에 깔아 두는 아주 작은 흐린 그림
AVIF를 못 읽는 오래된 브라우저는 원래 .webp를 그대로 쓴다. 필요: Pillow 11.3 이상
"""
import base64
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'src/assets/images'


def avif(src: Path, out: str, width: int | None, quality: int) -> int:
    im = Image.open(src)
    if width and width < im.width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = src.with_name(out + '.avif')
    im.save(path, 'AVIF', quality=quality, speed=3)
    return path.stat().st_size


def blur(src: Path) -> str:
    im = Image.open(src).convert('RGB')
    im = im.resize((24, round(24 * im.height / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=40, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()


def main() -> None:
    blurs = {}
    for src in sorted((ROOT / 'banner').glob('*.webp')):
        widths = (1100, 750) if src.stem.endswith('-m') else (2560, 1600)
        sizes = [avif(src, f'{src.stem}-{w}', w, 54) for w in widths]
        blurs[src.stem] = blur(src)
        print(src.name, src.stat().st_size // 1024, '→', [s // 1024 for s in sizes], 'KB')
    (ROOT / 'banner/bannerBlur.json').write_text(json.dumps(blurs, indent=2) + '\n')
    for name in ('hero/1', 'hero/2', 'hero/3', 'icons/fds', 'icons/ba', 'icons/dim'):
        src = ROOT / f'{name}.webp'
        print(src.name, src.stat().st_size // 1024, '→', avif(src, src.stem, None, 60) // 1024, 'KB')
    src = ROOT / 'hero/4.webp'
    print(src.name, src.stat().st_size // 1024, '→', [avif(src, f'4-{w}', w, 48) // 1024 for w in (2560, 1280)], 'KB')
    src = ROOT / 'location/1.webp'
    print(src.name, src.stat().st_size // 1024, '→', avif(src, '1', 900, 45) // 1024, 'KB')


if __name__ == '__main__':
    main()
