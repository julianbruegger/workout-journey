# Lessons log

Newest entry first. Never delete entries.

## L-001 Type the expected location before mutating a major incident
- Date, commit: 2026-12-29, package 1 rules engine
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
