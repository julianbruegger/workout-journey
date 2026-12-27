"""Rebuild the bundled terrain grids. Only needed when regenerating map data."""

from concurrent.futures import ThreadPoolExecutor
from argparse import ArgumentParser
from io import BytesIO
from pathlib import Path
from time import sleep
from urllib.request import urlopen
import json

import numpy as np
from PIL import Image
import shapely


DESTINATION = Path(__file__).resolve().parent.parent / 'src' / 'miniature'
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium'
LAKES = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes'
# Name, zoom, width, height, west, north, east, south.
REGIONS = [
    ('europe', 5, 560, 720, -6, 71.5, 34, 44),
    ('alps', 8, 576, 432, 5.5, 48.5, 11.5, 45.5),
    ('arctic', 8, 576, 432, 12, 70, 25, 66),
]


def download(url):
    for attempt in range(4):
        try:
            with urlopen(url, timeout=25) as response:
                return response.read(), response.headers.get('x-amz-meta-x-imagery-sources', '')
        except OSError:
            if attempt == 3:
                raise
            sleep(2 ** attempt)


def load_tile(tile):
    z, x, y = tile
    raw, metadata = download(f'{TILES}/{z}/{x}/{y}.png')
    with Image.open(BytesIO(raw)) as encoded:
        if encoded.size != (256, 256) or encoded.mode != 'RGB':
            raise ValueError(f'Unexpected Terrarium elevation format at {tile}')
        red, green, blue = np.asarray(encoded, dtype=np.float32).transpose(2, 0, 1)
        metres = red * 256 + green + blue / 256 - 32768
    sources = {path.strip().split('/')[0] for path in metadata.split(',') if path}
    return x, y, metres, sources


def sample(terrain, xs, ys):
    """Interpolate pixel-centred elevations and retain some peak relief at coarse scale."""
    i = np.floor(xs).astype(int)
    j = np.floor(ys).astype(int)
    dx = xs - i
    dy = (ys - j)[:, None]
    rows = terrain[:, i] * (1 - dx) + terrain[:, i + 1] * dx
    center = rows[j] * (1 - dy) + rows[j + 1] * dy
    # Include nearby source peaks within the footprint of each reduced sample.
    high = center.copy()
    for shift_y in (-0.4, 0, 0.4):
        for shift_x in (-0.4, 0, 0.4):
            x = np.rint(xs + np.gradient(xs) * shift_x).astype(int)
            y = np.rint(ys + np.gradient(ys) * shift_y).astype(int)
            np.maximum(high, terrain[np.ix_(y, x)], out=high)
    return np.where(center > 0, center * 0.75 + high * 0.25, 0)


def lake_mask(grid, longitude, latitude, lakes):
    for lake in lakes:
        west, south, east, north = lake.bounds
        cols = np.flatnonzero((longitude >= west) & (longitude <= east))
        rows = np.flatnonzero((latitude <= north) & (latitude >= south))
        if not len(cols) or not len(rows):
            continue
        inside = shapely.contains_xy(lake, longitude[cols], latitude[rows, None])
        y, x = np.nonzero(inside)
        if len(y):
            cells = rows[y], cols[x]
            # Use one level per lake so the water surface doesn't inherit foothills.
            elevation = np.percentile(np.abs(grid[cells]), 20)
            grid[cells] = -max(1, round(elevation))


def generate(lakes, name, zoom, width, height, west, north, east, south):
    lon = np.linspace(west, east, width)
    lat = np.linspace(north, south, height)
    pixels = 256 * 2**zoom
    xs = (lon + 180) / 360 * pixels - 0.5
    ys = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) * pixels / 2 - 0.5
    # Include at least half a sample interval beyond each edge.
    left = int((xs[0] - 4) // 256)
    top = int((ys[0] - 4) // 256)
    right = int((xs[-1] + 4) // 256) + 1
    bottom = int((ys[-1] + 4) // 256) + 1
    tiles = [(zoom, x, y) for x in range(left, right) for y in range(top, bottom)]
    print(f'{name}: {len(tiles)} terrain tiles at zoom {zoom}', flush=True)
    terrain = np.empty(((bottom-top)*256, (right-left)*256), dtype=np.float32)
    sources = set()
    with ThreadPoolExecutor(max_workers=6) as executor:
        for x, y, data, fields in executor.map(load_tile, tiles):
            i, j = (x-left)*256, (y-top)*256
            terrain[j:j+256, i:i+256] = data
            sources.update(fields)
    grid = sample(terrain, xs - left*256, ys - top*256)
    lake_mask(grid, lon, lat, lakes)
    if not (np.isfinite(grid).all() and np.abs(grid).max() < 5500 and grid.max() > 1300):
        raise ValueError(f'Unexpected terrain range in {name}')
    print(f'  providers: {sorted(sources)}. Peak {grid.max():.0f} m, lake cells {(grid < 0).sum()}', flush=True)
    return np.rint(grid).astype('<i2').tobytes()


def verify(data, name, zoom, width, height, west, north, east, south):
    grid = np.frombuffer(data, dtype='<i2').reshape(height, width)
    checks = {
        'europe': [(4, 55, 0, 0), (19.6, 57, 0, 0), (6.865, 45.833, 2500, 4900)],
        'alps': [(8.253, 46.979, 1400, 2300), (6.865, 45.833, 4200, 4900),
                 (6.5, 46.45, -400, -330), (8.5, 46.9867, -500, -380)],
        'arctic': [(17.05, 68.426, 0, 0), (20.22, 67.86, 300, 750), (17.43, 68.44, 1, 200)],
    }
    for lon, lat, minimum, maximum in checks[name]:
        col = round((lon-west)/(east-west)*(width-1))
        row = round((north-lat)/(north-south)*(height-1))
        if not minimum <= grid[row, col] <= maximum:
            raise ValueError(f'{name} ({lon}, {lat}) unexpected sample {grid[row, col]}')
    print(f'{name}: {len(data)} bytes, {len(checks[name])} reference locations passed')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check bundled data offline')
    args = parser.parse_args()
    if args.check:
        for spec in REGIONS:
            verify((DESTINATION / (spec[0] + '.bin')).read_bytes(), *spec)
    else:
        lakes = []
        for suffix in ('.geojson', '_europe.geojson'):
            features = json.loads(download(LAKES + suffix)[0])['features']
            lakes.extend(shapely.from_geojson(json.dumps(f['geometry'])) for f in features if f['geometry'])
        arrays = [generate(lakes, *spec) for spec in REGIONS]
        for spec, data in zip(REGIONS, arrays):
            verify(data, *spec)
        DESTINATION.mkdir(parents=True, exist_ok=True)
        for spec, data in zip(REGIONS, arrays):
            (DESTINATION / (spec[0] + '.bin')).write_bytes(data)
