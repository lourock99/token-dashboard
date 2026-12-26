# Token Dashboard verification map

Maintained source for verifying Token Dashboard's offline CLI scanner, SQLite cache, HTTP/SSE server, and static web UI using synthetic fixtures.

## Baseline preconditions

- Synthetic fixture seeded at `/tmp/token-dash-verify-*/` via `node scripts/verify-token-dashboard.mjs seed-fixture <dir>`.
- Never touch `~/.claude/token-dashboard.db` or `~/.claude/projects/`.
- `node scripts/verify-token-dashboard.mjs doctor --url http://127.0.0.1:8183` exits `0`.

## Driving conventions

- Verify CLI commands with `verify-cli` and browser views with `run <journey.json>`.
- Keep proof bundles under `/tmp/verify-evidence/token-dashboard/`.

## Feature entry contract

Each feature file starts with an H1 title and summary paragraph, followed by four H2 sections: `Sub-features`, `How to get to it (user POV)`, `Driving it with verify-token-dashboard.mjs` (starting with `Preconditions:`), and `Gotchas`.

## Features

- [CLI scan and deduplication](./cli-scan-and-dedup.md) covers `scan`, `today`, `stats`, `tips`, and `(session_id, message_id)` deduplication.
- [Dashboard overview](./dashboard-overview.md) covers `/`, `/api/overview`, and SSE live updates.
- [Sessions and projects](./sessions-and-projects.md) covers `/api/projects`, `/api/sessions`, and drill-down views.
- [Pricing and tips](./pricing-and-tips.md) covers `/api/plan`, `pricing.json` cost estimates, and optimization tips.
