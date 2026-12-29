# Lessons log

Newest entry first. Never delete entries.

## L-009 Preserve the browser path in fixture overrides
- Date, commit: 2026-12-29, package 7 verification
- Trigger: Three enlarged-text browser launches failed and the official headless shell download was denied.
- What went wrong: The tests looked in an empty default browser cache even though system Chromium was available.
- Cause (proven or suspected): Proven. The fixture replaced the configured launch options, discarding the installed executable path. The download host returned HTTP 403.
- Fix: Forward the configured path in the fixture and keep the original minimum font setting.
- Check: `tests/reflow.spec.ts` verifies the rendered 24 px text and the journey controls.
- Seen: 1

## L-008 Forward every canvas overload in the frame probe
- Date, commit: 2026-12-29, package 7 verification
- Trigger: The type check rejected a new measurement wrapper that ran successfully in Chromium.
- What went wrong: The wrapper’s argument tuple required nine parameters even for a three-parameter canvas call.
- Cause (proven or suspected): Proven. TypeScript Parameters picked the last drawImage overload.
- Fix: Use Reflect.apply to forward the variadic call unchanged.
- Check: The support-types phase of `scripts/soc/verify.mjs` checks `scripts/soc/speed.spec.ts`.
- Seen: 1

## L-007 Cache static artwork between character frames
- Date, commit: 2026-12-29, package 7 verification
- Trigger: The first production speed measurement returned 41.64 fps.
- What went wrong: Stepped character frames repeatedly painted the whole city and desk.
- Cause (proven or suspected): Suspected excessive canvas work. A repeat measurement after caching showed a median of 55.03 fps.
- Fix: Render the city, shelf, lamp and train artwork once per scene. Reuse Pip’s poses and composite the moving train, changing signals and weather.
- Check: `scripts/soc/speed.spec.ts` counts painted frames at 4× CPU slowdown.
- Seen: 1

## L-006 Verify purchases before testing an equipment bonus
- Date, commit: 2026-12-29, 4c51ff7
- Trigger: Wrong assumption about simulated ownership before the recovery test.
- What went wrong: The test expected 52 health with the rescue kit. The player came back at 50.
- Cause (proven or suspected): Proven. The cheapest-first player owned only items 0–8 at day 180. The kit is item 9.
- Fix: The targeted test saves for the kit first and checks ownership. G3 retains its original purchase order.
- Check: `src/game/watchCareer.test.ts` checks the equipped player. `src/game/watch.test.ts` retains the unequipped return at 50.
- Seen: 1

## L-005 Keep demo report selection local
- Date, commit: 2026-12-29, 476da89
- Trigger: The existing four-report rotation check failed after adding the remaining rooms.
- What went wrong: The fifth practice report switched rooms instead of showing a new variant of the first case.
- Cause (proven or suspected): Proven. Indexing a global catalog by total fixes selected the first case from another room.
- Fix: Select the least-read report from the active room.
- Check: `scripts/soc/watch.spec.ts` plays through the first four investigations and verifies the next evidence.
- Seen: 1

## L-004 Use the installed parser API
- Date, commit: 2026-12-29, 045c5e2
- Trigger: Wrong assumption about the TypeScript tool.
- What went wrong: The source scan could not read the compiler's ScriptTarget.
- Cause (proven or suspected): Proven. The installed TypeScript 7 package default export provides version information, without the previous compiler API.
- Fix: Parse TypeScript and TSX with Vite's existing parseSync export and verify parse results before inspecting calls.
- Check: `scripts/soc/read-only.test.mjs`
- Seen: 1

## L-003 Run frozen Journey comparisons in isolation
- Date, commit: 2026-12-29, 6ef241c and package 7 verification
- Trigger: Previously green G7 timed out on desktop in a combined browser run and later on its own.
- What went wrong: Playwright could not capture the desktop image in five seconds. No pixel comparison completed for that image.
- Cause (proven or suspected): Suspected slow WebGL initialization. The first isolated rerun passed but the timeout recurred with only one worker. The interactive controls and fonts can be ready before the 3D scene.
- Fix: Give G7 a dedicated single-worker run. Also require the actual 3D canvas and verify its signal before comparing the unchanged pixels with the same screenshot timeout.
- Check: `scripts/soc/narvik.spec.ts` checks the active 65 km signal with `--workers=1`.
- Seen: 2

## L-002 Check the actual width of answer text
- Date, commit: 2026-12-29, 6ef241c
- Trigger: The phone screenshot showed broken answers despite a document with no horizontal overflow.
- What went wrong: The text ran down a 24 px column.
- Cause (proven or suspected): Proven. A station-case selector for a letter badge also matched the entire answer in Night watch.
- Fix: Scope station fieldset styles to the station view and allow answer text to fill the row.
- Check: `scripts/soc/watch.spec.ts` checks the rendered width of every response at both viewports.
- Seen: 1

## L-001 Type the expected location before mutating a major incident
- Date, commit: 2026-12-29, 02cc29d
- Trigger: Type check failed after the new major-stage test passed in Node.
- What went wrong: TypeScript reported TS7022 for the expected target in the stage loop.
- Cause (proven or suspected): Suspected circular inference from the assertion narrowing a property on the same mutable record.
- Fix: Capture the next room as an explicit `Room` before the response.
- Check: `npm run typecheck` covers `src/game/watch.test.ts`.
- Seen: 1

### Entry template

```markdown
## L-001 Short title
- Date, commit:
- Trigger: (gate, review finding, revert, denied command, correction)
- What went wrong:
- Cause (proven or suspected):
- Fix:
- Check: (path of the test or gate, or "none, because ...")
- Seen: 1
```
