# Mountain light on the relief map

## Built

The [terrain lighting function](../src/miniature/reliefLight.ts) colours the triangles of a local [elevation grid](terrain.md). Sunlit snow is ivory, shaded snow turns blue and steep faces expose grey rock. The northern palette carries snow farther down the slopes. Glacial lakes and fjords lighten near land. The function changes only the colours. The track, saved trip and [cost of a climb](gameplay.md) stay independent of the lighting.

## Decisions

- Pass signed heights in model units, the height scale per metre and the spacing along each axis. Use the southeast corner to address a cell. Triangle 0 touches its northeast corner and triangle 1 touches its southwest corner. This preserves the same diagonal the [railway](map.md) follows. Heights at and below zero identify water. Their magnitudes supply the physical surface height.
- The Alpine view faces the morning light from the southeast. This separates ivory snow and shaded rock on the opening view of Pilatus. Other local views use light from the southwest. The miniature buildings follow the same sun. Each column inherits the silhouette of ridges closer to the light source. Interpolating this silhouette across rows softens distant shadows and can lose a very narrow peak. Opposing slopes reduce sky light on enclosed valley floors. The calculation takes time proportional to the number of samples.
- Each face gets one linear RGB colour for an unlit material. The camera can turn without recasting the shadows. A new grid or sun direction requires a fresh pass. The calculation only sees the terrain within the cutaway, so a ridge outside the grid cannot cast a shadow into view.
- Two sweeps estimate distance to land in grid cells. This gives the water a turquoise rim without inventing seabed geometry. The colours convey an impression of depth. Neither water depth nor seasonal snow cover is measured.

## Verification

All eight cases in `node --test src/miniature/reliefLight.test.ts` passed. They check warm and cool slopes, shadow direction under both suns, a ridge casting a finite shadow across level ground, a sheltered valley floor, the shoreline diagonal, lake and sea colour, regional snow lines, bounded colours and repeatability. `npm run typecheck` passed.

On sampled grids of 174 × 151 points, a warmed local Node run typically took 4–6 ms to compute the lighting and read all 51,900 triangle colours. The timing excludes grid loading, geometry assembly and display. Reviewed [the Alps on a phone viewport](screenshots/07-alpine-relief.png) and the [last pass in the Arctic](screenshots/05-riksgransen.png). Physical device frame rates still need testing.
