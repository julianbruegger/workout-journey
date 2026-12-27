# Postcards and native sharing

## Built

Open **Trip log** after reaching Lucerne at km 15. The postcard shortcut on Journey focuses the station picker and brings the souvenir into view. Select any reached station to see its [miniature railway photograph](station-photo.md), numbered stamp and joke. **Save postcard as PNG** downloads the selected 1200 × 630 image. **Share postcard** appears when the browser accepts the prepared PNG for native file sharing.

The exported image contains the selected vehicle and landscape, station name, route kilometre, collection number, game title and joke. Compare [Lucerne, number 01](screenshots/postcard-lucerne.png) with [Narvik, number 20](screenshots/postcard-narvik.png). The date and lifted weight appear only in the log. The app sends just the file to the device chooser. It does not upload a postcard to the server.

## Decisions

- A [workout replay](workout-ride.md) links to the last station reached during that session. Pass its kilometre to the picker and move keyboard focus there, even if a newer card is already on display. If several stations were reached, the picker contains the others. Only offer the link while the current vehicle and progress still cover that ride.
- The browser prepares one image as the card approaches the viewport. Opening a workout deep in the log can skip that work entirely. Rendering before a tap lets the device open its native chooser immediately. The download and share actions use the same PNG.
- Each stop has a fixed camera for the four vehicles. A narrow screen crops the edges of the photo and lays out the text below it. The PNG uses the full 1200 px scene with two lines available for the caption. Both layouts reuse the [stamp and postmark](../src/postcardArt.ts). Its number follows the route order. Its kilometre is always the station distance, even after a detour.
- Selecting **2D** on Journey gives the illustrated edition in Trip log. If the miniature renderer or graphics context is unavailable, the same SVG artwork supplies the export. Its accessible description stays available in both modes.
- Each station and vehicle combination gets fresh export controls. Changing the selection discards the previous result and ignores any late rendering work. The exporter receives the public station facts and scene only.
- A browser that rejects the file capability check still offers the download. Cancelling the chooser is silent. A sharing failure suggests saving the file. If image preparation fails, **Retry postcard** renders it again.

## Rest day pass

**Built.** After an eight-day break, choose **Rest day pass** in the [landscape](screenshots/02-black-forest.png). Stamp Berta’s note, then save the [1080 × 1350 PNG](../public/rest-day-pass.png) or choose **Share pass** on a device with native file sharing. Each opening starts with a fresh stamp. [Trip log](interface.md#demo-controls-and-feedback) keeps the option available for earlier qualifying breaks. The demo shortcut is **Add demo workout → Skip 8 demo days**.

**Decisions.** Berta takes responsibility for the delay. A rest day costs no progress. The pass does not count toward station completion. The [selector](../src/game/restDay.ts) uses the [trip’s own time limits](gameplay.md), so a new workout can remove the cow from the current scene while the souvenir remains in the log. Opening the pass pauses a running replay. Closing it returns focus to the opener. Stamping changes only this dialog and stores nothing.

The [artwork](../scripts/rest-day-art.js) poses the miniature cow in front of Pilatus, gives her a conductor’s cap and prints a hoof mark on the same sheet. The browser loads the sheet only when requested. It reveals the seal on a tap or key press, with no animation under reduced motion. A single file keeps the export identical in 2D and 3D. It contains no date, trip details or identity. Sharing and downloads use the [same helpers](../src/sharePng.ts) as station cards.

**Rebuild.** With dependencies and Playwright Chromium installed, run `node scripts/rest-day.mjs --proof` to render a preview under `test-results`. Omit `--proof` to update the public image. No running app is needed. Keep the mark in the clear area between 65% and 95% of the sheet width and 67% and 91% of its height. The [stamp animation](../src/rest-day.css) uses those boundaries. Rebuild the app image after changing the sheet.

**Verification.** The [rule checks](../src/game/restDay.test.ts) cover the exact eighth day, an earlier return, a timed arrival, a different vehicle and replay limits. The [browser checks](../tests/restDay.spec.ts) exercise stamping, focus, reduced motion, replay pause, the file chooser, retry and sign-out. The [screenshot script](../scripts/showcase.mjs) compares the downloaded image byte for byte with the static file. Native file sharing on a physical device still needs verification.

## Verification

All 18 [sharing cases](../tests/sharing.spec.ts) passed in Chromium, Firefox and WebKit using synthetic journeys and a simulated share chooser. They cover click timing, PNG support, payload fields, file dimensions, public text, stale renders, changed vehicles, recovery after rendering failure, cancellation and download fallback. The mobile check compares the exported scene and stamp to the two source canvases, checks the picker description and runs an accessibility scan. Other checks exercise unavailable graphics and the explicit 2D setting. See the [station camera checks](station-photo.md#verification) for the 80 station and vehicle combinations.

A 320 × 568 layout check rendered all 20 cards in each browser. All 60 showed miniature artwork and the full card fit in the viewport. The longest caption line ended before x = 759 and the lowest glyph reached y = 584, clear of the postmark and the striped edge.

The native chooser and recipient apps on a physical phone remain unverified. Before release, share a postcard to a private local target, inspect the file, then cancel a second attempt and confirm downloads remain available.
