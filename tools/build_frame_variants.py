"""Reproducibly derive scroll frames; never overwrite the master images."""
from pathlib import Path
from PIL import Image, ImageOps
from concurrent.futures import ThreadPoolExecutor
import json
import hashlib
from io import BytesIO

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / '30fps_webP_small'
OUT = ROOT / 'media' / 'hero'
VARIANTS = {'mobile': (960, 48), 'desktop': (1280, 54)}

def build(source):
    result = {'name': source.name, 'original': source.stat().st_size}
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened).convert('RGB')
        for name, (width, quality) in VARIANTS.items():
            copy = image.copy()
            copy.thumbnail((width, 10000), Image.Resampling.LANCZOS)
            target = OUT / name / source.name
            # Never ship a recompression larger than the master. Prefer quality before width.
            ceiling = max(4096, int(source.stat().st_size * (0.60 if name == 'mobile' else 0.85)))
            encoded = None
            for candidate in range(quality, 29, -6):
                stream = BytesIO()
                copy.save(stream, format='WEBP', quality=candidate, method=5)
                encoded = stream.getvalue()
                if len(encoded) <= ceiling:
                    break
            if len(encoded) >= source.stat().st_size:
                encoded = source.read_bytes()
            target.write_bytes(encoded)
            with Image.open(target) as validated:
                result[name] = {'bytes': target.stat().st_size, 'width': validated.width, 'height': validated.height}
    return result

def main():
    sources = sorted(SOURCE.glob('frame_*.webp'))
    assert [p.name for p in sources] == [f'frame_{i:04d}.webp' for i in range(1, 751)], 'Expected all 750 master frames'
    for variant in VARIANTS:
        (OUT / variant).mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as executor:
        frames = list(executor.map(build, sources))
    report = {'version': 1, 'frames': len(frames), 'originalBytes': sum(f['original'] for f in frames), 'variants': {}}
    for name, (width, quality) in VARIANTS.items():
        report['variants'][name] = {'maxWidth': width, 'quality': quality, 'bytes': sum(f[name]['bytes'] for f in frames), 'firstFrame': frames[0][name]}
    report['sourceDigest'] = hashlib.sha256(b''.join(hashlib.sha256(p.read_bytes()).digest() for p in sources)).hexdigest()
    (OUT / 'manifest.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, indent=2))

if __name__ == '__main__':
    main()