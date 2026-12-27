# Station photographs

## Built

The [postcard renderer](../src/miniature/stationPhoto.ts) takes a station kilometre and a vehicle, then paints a 1200 × 360 view of the [miniature railway](scenery.md) into the top of a canvas. All 20 collectible stations have their own camera position. Lucerne looks across the viaduct toward the cable car. Basel, Kassel, Sundsvall and Kiruna look over the vehicle toward the track ahead. Narvik frames the illuminated station under the northern lights.

The scene contains the [selected model](models.md) and the regional landscape. It omits temporary obstacles, detour signs, workout details and controls. The [postcard component](postcards.md) handles captions, the stamp, illustrated fallback and sharing.

## Decisions

- Use a fixed composition for each station. The region shares its [landmarks](landmarks.md) with Journey, but the postcard can show a different angle from the player's camera. The foreground line stays level. These miniature views are illustrative.
- Pull back for the long freight train and aim toward its nearer end on oblique views. The phone preview crops the 1200 px image to its central 864 px. Trees and buildings at the edges may disappear, but the train stays in the frame.
- Render one frame at the export resolution regardless of screen density. Copy it synchronously before the browser clears the WebGL buffer, then release the geometry, materials, textures, renderer and temporary context. This incurs setup work for each new selection and keeps the log free of an idle 3D scene. Missing WebGL 2 or a lost context raises an error for the caller to handle.

## Verification

TypeScript and the [projection test](../src/miniature/stationPhoto.test.ts) passed. The test checks the landscape and a distinct view at every station, projects every vehicle vertex and verifies the 80 combinations fit the phone crop with room to spare.

Reviewed all 80 images in isolated Chromium at a device scale factor of 2.5. The test filled a 1200 × 630 canvas with a marker colour and verified that only the top 360 rows changed. It checked context release after each render and after a failed copy, plus missing WebGL and context loss. Firefox and WebKit also rendered the Lucerne and Narvik rail bike views. Physical phone performance and native sharing remain unverified.
