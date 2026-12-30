"""Check the numeric fixture against an unpacked OCR-D-GT-VD-SBB snapshot.

Run python extract.py /path/to/unpacked/source. No network or file writes.
The source revision, changes and licensing are documented in ATTRIBUTION.md.
"""
from pathlib import Path
import gzip
import hashlib
import json
import re
import sys
from xml.etree import ElementTree as ET


def compact(x):
    return (json.dumps(x, separators=(',', ':')) + '\n').encode('ascii')


def tag(element):
    return element.tag.split('}')[-1]


def box(element, width, height):
    coords = element.find('{*}Coords')
    if coords is None or not coords.get('points'):
        raise ValueError(tag(element) + ' missing coordinates')
    pairs = coords.get('points').split()
    if not all(re.fullmatch(r'-?\d+,-?\d+', point) for point in pairs):
        raise ValueError(tag(element) + ' malformed coordinates')
    xs, ys = zip(*(tuple(map(int, point.split(','))) for point in pairs))
    left, top, right, bottom = min(xs), min(ys), max(xs), max(ys)
    if not (0 <= left < right <= width and 0 <= top < bottom <= height):
        raise ValueError(tag(element) + ' invalid bounds')
    return [left, top, right, bottom]


def get(data):
    if b'<!ENTITY' in data or b'<!DOCTYPE' in data:
        raise ValueError('External declarations')
    pages = ET.fromstring(data).findall('.//{*}Page')
    if len(pages) != 1:
        raise ValueError('Expected a single page')
    page = pages[0]
    width, height = int(page.attrib['imageWidth']), int(page.attrib['imageHeight'])
    if min(width, height) < 1 or max(width, height) > 2147483647:
        raise ValueError('Invalid size')
    regions = [e for e in page if tag(e) in ('TextRegion', 'TableRegion')]
    if not regions:
        return None
    lines = page.findall('.//{*}TextLine')
    if len(regions) > 256 or not 1 <= len(lines) <= 65535:
        raise ValueError('Unexpected annotation count')
    return (width, height, [box(e, width, height) for e in regions],
            [box(e, width, height) for e in lines])


def check(root):
    here = Path(__file__).resolve().parent
    for upstream, local in [('CITATION.cff', 'CITATION.cff'), ('LICENSE.md', 'LICENSE-DATA.md')]:
        if (root / upstream).read_bytes() != (here / local).read_bytes():
            raise ValueError('Source attribution changed')
    files = sorted(root.glob('data/*/OCR-D-GT-PAGE/*.xml'),
                   key=lambda f: f.relative_to(root).as_posix())
    manifest = [[f.relative_to(root).as_posix(), hashlib.sha256(f.read_bytes()).hexdigest()]
                for f in files]
    if len(files) != 348 or hashlib.sha256(compact(manifest)).hexdigest() != 'a41b544faa95f6816f88ed3f00bdc42e4bff16ab6ca3973dc036483b9560f461':
        raise ValueError('Expected the pinned 348 PAGE XML files in source order')
    excluded, pages = [], []
    for i, file in enumerate(files, 1):
        geometry = get(file.read_bytes())
        if geometry is None:
            excluded.append(i)
            continue
        W, H, regions, lines = geometry
        pages.append(dict(id=i, W=W, H=H, regions=regions, lines=lines))
    if excluded != [38, 40, 204, 210, 247, 248, 249, 263, 345, 346, 347, 348] or len(pages) != 336:
        raise ValueError('Unexpected selection')
    if compact(pages) != gzip.decompress((here / 'geometry.json.gz').read_bytes()):
        raise ValueError('Coordinates differ')
    print('PASS: all 348 sources, 336 selected geometries and both attribution files')


if __name__ == '__main__':
    check(Path(sys.argv[1]).resolve())
