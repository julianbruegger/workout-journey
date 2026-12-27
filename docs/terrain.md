# Terrain grids for the miniature railway

## Built

The [route map](map.md) has three local elevation grids in `src/miniature/`. The overview covers all stations. Higher-detail grids cover the Swiss and Norwegian ends. Loading a grid needs no external elevation service, account or map key.

| File | Columns × rows | Longitude west to east | Latitude north to south | Source zoom | Bytes |
| --- | --- | --- | --- | --- | --- |
| `europe.bin` | 560 × 720 | −6° to 34° | 71.5° to 44° | 5 | 806,400 |
| `alps.bin` | 576 × 432 | 5.5° to 11.5° | 48.5° to 45.5° | 8 | 497,664 |
| `arctic.bin` | 576 × 432 | 12° to 25° | 70° to 66° | 8 | 497,664 |

These sizes are the original grids. In the [local production build](runtime.md#first-ride-loading) the three files total 944,951 bytes with Brotli and 986,406 bytes with gzip. Each response decodes to the original grid. The [clean Compose check](runtime.md#clean-demo-smoke-test) compares the bytes of all three representations.

Each headerless grid contains little-endian signed 16-bit integers in row-major order. The first sample is the northwest corner. Both boundaries are inclusive. The magnitude is elevation in metres. A positive value is land, zero marks sea level and negative values mark lakes. Use the absolute elevation of each vertex before interpolation to keep the shoreline at the lake's surface.

### Terrain between Hauenstein and Riksgränsen

The [regional panorama](../src/miniature/regionalTerrain.ts) runs from km 65 to km 3,520 in the [full ride](next-rides.md#4-make-the-mountains-feel-continuous). It connects the two detailed crossings. One curved railway carries all four vehicles through the foothills, Black Forest, farmland, Danish straits, Swedish lakes and snowy approach to the pass. Each view uses the European grid already available to the map.

## Decisions

- The [atlas, map and panorama](../src/game/stations.ts) interpolate coordinates along the same line. The panorama takes a cross-section every 10 route kilometres, using the direction over the surrounding 160 km to smooth corners. It places the sections along a long model with four route kilometres per horizontal unit, so the camera can follow the train continuously.
- The film exaggerates distant ridges and lowers foreground peaks for sight lines. It widens selected waterways and puts water at a common height for boats. These changes apply to the scenery only. For approximate elevation, use the [expanded map](map.md).
- The regional railway samples the track every 2.5 km. Carriages follow model distance along that track. Fifteen adjoining terrain meshes share an elevation grid so the renderer can skip distant strips. Positions retain full precision. The static meshes use one byte per component for colours and normals to limit memory at the cost of slight shading quantisation.

- Convert the source Web Mercator tiles to a grid with uniform spacing in longitude and latitude. A coordinate maps to column `(longitude − west) / (east − west) × (columns − 1)` and row `(north − latitude) / (north − south) × (rows − 1)`. This lets stations and terrain use the same geographic coordinates.
- Blend 75% of the interpolated land height with 25% of the highest nearby sample to keep narrow ridges visible after reduction. Flatten sea and below-sea-level land to zero. Estimate a single surface for each mapped lake from the lower fifth of the enclosed elevation distribution to limit shoreline contamination.
- The reduced data sacrifices small islands, narrow fjords and exact summits. Use the grids for scenery. The [game's climb requirements](gameplay.md) remain independent of the terrain.

## Sources and credits

The grids were generated on 26 December 2026 using [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/). The tile metadata identified ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration and SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey. See [terrain provider attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [source selection by zoom](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md).

Lake outlines come from [Natural Earth 1:10m lakes and reservoirs](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-lakes/), including the [global](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_lakes.geojson) and [European](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_lakes_europe.geojson) layers.

## Verification

TypeScript and 43 station, terrain, map and crossing tests passed. The five [regional terrain tests](../src/miniature/regionalTerrain.test.ts) use the bundled European grid. They check both shoulders over 13,820 quarter-kilometre intervals, all 14 mesh boundaries, water levels, seeking with every vehicle, repeatable colours and geometry disposal. The panorama and bridge use 6.49 MB of vertex attributes, excluding instance buffers, rolling stock and scenery.

A separate Node survey sampled 27,660 [camera views](../src/miniature/regionalCamera.ts) across four vehicles and five aspect ratios. The transformed carriage bounds stayed inside the frame. Sampled lines from the camera to their corners cleared the terrain. The survey excludes trees and buildings. Check sustained memory use and frame rate on physical phones.

The generator was run with Python 3.14, NumPy 2.4.2, Pillow 12.1 and Shapely 2.2. These are authoring dependencies. The production app uses the binary files directly.

- `python scripts/terrain.py --check` checks file shape and ten reference samples offline. The checks passed for the North Sea, Baltic Sea, Mont Blanc at both scales, Pilatus Kulm, lakes Geneva and Lucerne, Ofotfjord, Kiruna and Narvik.
- `python scripts/terrain.py` retrieves 134 elevation tiles and two lake layers, validates all grids and replaces the three files. The measured peaks were 3,480 m in the overview, 4,619 m in the Alps and 1,819 m in the Arctic grid. Updated upstream data can change the results. Recheck coastline and station placement after regeneration.

The checks verify the sampled data. Camera perspective, visual exaggeration and interaction require separate browser checks.
