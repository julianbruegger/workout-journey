# Breach Press decisions

## Compatibility

- Keep the existing station cases available on the same page. Their saved IDs, patch progress, repeatable practice and eight-credit opening are covered by existing tests. The management shift needs a separate balance because changing the value of earlier actions would rewrite old progress. Make entry visible from the existing room and remember the player's choice.
- Keep the Journey session and demo storage read-only. The server's recap keys are scoped to a session and change after sign-in. A timestamp is also insufficient to identify an edited workout. The new import needs a stable opaque key confined to SOC, with no raw identifiers, tokens or exercise details in the game save.
- Use the machine's UTC clock for the overnight deadline. Player days use the player's local calendar. Use fixed dates and synthetic data only inside tests.

## Verification environment

Playwright owns the production server for each run and refuses to reuse a listener on port 3000. The server starts in a temporary directory with a fresh database, the built assets, migrations and Hevy disabled. Prefer the installed Chromium on this Linux host. A different browser or fonts may change pixels.
