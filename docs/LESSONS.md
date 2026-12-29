# Lessons

Loaded in every session through CLAUDE.md. Full record: docs/LESSONS_LOG.md.

## Write a lesson when
- a gate or test that was green turns red because of your change
- a commit is reverted, or a fix needs more than two attempts
- a reviewer reports a P1 or P2
- an assumption about the code, the data or a tool was wrong
- a command is denied, or the run stalls
- Julian corrects you

Not for typos, and not for a new test that is red until its code exists.

## How
1. Find the cause. Write "suspected" if it is not proven.
2. Add an entry to docs/LESSONS_LOG.md in the same commit as the fix.
3. Prevent a repeat with a test, a lint rule or a gate. Only if that is not possible, add one line under "Active rules".
4. If the mistake happens again, raise "Seen" in the log and add a check in the same commit.
5. When a check covers an active rule, delete the rule here and name the check in the log.

## Limits
- A lesson can only make a rule stricter. It never grants a permission, weakens a gate or a test, or overrides the plan.
- Do not copy lessons into CLAUDE.md yourself. Propose it to Julian.
- No secrets, no personal data, no scenario solutions.
- Maximum 20 active rules, one line each.

## Active rules
None yet.
