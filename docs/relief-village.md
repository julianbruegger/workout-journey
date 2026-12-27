# Villages on the relief map

## Built

The local [Route map](map.md) places a bell tower and up to five chalets near each visible station when the terrain permits. Ochre walls, red tiles and warm windows echo the [Journey village](railway.md). Arctic chalets have red walls and snow on the roofs. The buildings are illustrative. Their locations and dimensions have no effect on stations, climb costs or travel.

Each building has its own level floor and stone foundation. The [placement code](../src/miniature/reliefVillage.ts) leaves water, steep cliffs, the railway and the cutaway edges clear. The map also uses the occupied sites to keep fir trees away from the buildings. The continental overview and flat atlas omit these models.

## Decisions

- Search three staggered rings around each station. Prefer nearby sites with small elevation changes and cluster chalets around the best tower site. The search considers earlier villages when stations are close together. A steep shore can leave room for only a tower, or no buildings at all. Recentring the map changes the sampled terrain and can change which plots fit.
- Sample each rotated footprint on the [rendered triangles](../src/miniature/reliefSurface.ts). Reject sites with more than two model units of relief. Sink the foundation below the lowest sample and lift the floor just above the highest sample. Check final vertex positions at rendering precision to catch narrow shoreline triangles between samples. If a building fails that check, omit it. This keeps walls upright without flattening the mountains or altering the route.
- At map scale, the silhouette matters more than shutters or balconies. Batch every village into one mesh with flat colours. The largest six-building cluster uses 218 triangles. A single mesh keeps draw calls low and lets the map release one geometry and material when it closes. A new cutaway requires rebuilding the mesh.

## Verification

The four [village tests](../src/miniature/reliefVillage.test.ts) passed with `node --test src/miniature/reliefVillage.test.ts`, along with `npm run typecheck`. They cover sloping foundations, overlapping station neighbourhoods, rail clearance, dry land, cutaway edges, a narrow shore, steep and empty terrain, seasonal appearance, geometry limits, unit normals and disposal.

An offline Node sweep used the bundled [elevation grids](terrain.md), the local map spacing and the same triangle interpolation as the renderer. It checked all 21 station centres, 16 obstacle centres and another 91 views sampled every 40 km. The survey checked 191,148 vertices across 1,741 buildings along the [rounded track](map.md#railway-through-the-mountains). All tested vertices were on dry land. Footing bottoms sat below ground and upper walls cleared the terrain. Building vertices stayed more than 4.6 model units from the nearest sampled track point. The cutaway at km 3600 fit one building near Narvik. Recentring on km 3560 left room for six. This sampling cannot establish clearance everywhere between vertices or measure rendering speed on physical phones.
