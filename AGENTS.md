# Narvik or Bust

These instructions apply throughout this repository. Follow them automatically on every task.
Start by reading README.md and docs/status.md. Read the relevant topic files before editing.
Write repository documentation and product copy in English. Reply to the user in their language.

## Finish each change with documentation

- Every contributor, including each subagent, owns a written handoff in the relevant topic document. Record **Built** (observable behavior and boundaries), **Decisions** (choice, reason and trade-off), and **Verification** (checks run, results and remaining gaps). Update existing sections instead of appending session diaries. Do not present a proposal as implemented.
- For parallel work, assign each agent a distinct topic file before editing. The integrating agent reviews the handoffs, reconciles shared references, adds the combined changelog entry and updates status after integration tests. A chat summary alone does not count as documentation.
- For implementation, test, configuration, dependency or infrastructure changes, add a short entry under Unreleased in CHANGELOG.md in the same change. Group related work. Describe the effect and any action required.
- Update the affected reference in place. Use docs/gameplay.md for rules, units and examples, docs/architecture.md for components, storage, integration and decisions, README.md for setup and commands. Add focused pages under docs/ when necessary and link them from README.md.
- Update docs/status.md when shipped capabilities, verification gaps, blockers or next steps change. Keep a concise handoff that another agent can use. Distinguish planned from working features. Record consequential decisions with their reason and trade-off in the relevant topic file.
- Run relevant tests and verify examples. Report what passed and what remains unverified. Run `node scripts/check-docs.mjs` last and resolve missing documentation. Review your own diff even if another contributor already edited the changelog.
- In your final response mention documentation updated and checks run. If the user limits edits, respect that scope and report any outstanding documentation.
- Read-only tasks and documentation-only corrections need no changelog entry. Avoid empty edits, transcripts and repetitive task logs.
- Never commit credentials, personal workout records, account identifiers, database files or local paths. Use synthetic examples. Do not commit, push or deploy unless requested.
