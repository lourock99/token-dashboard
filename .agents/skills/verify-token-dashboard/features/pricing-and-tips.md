# Pricing and tips

Pricing computes API-equivalent costs from `pricing.json`, tracks the selected plan (`api`, `pro`, `max`, `max-20x`), and surfaces dismissible optimization tips.

## Sub-features

- `plan-selection` reads and updates the active plan via `/api/plan`.
- `tips-engine` returns rule-based suggestions from `/api/tips`.

## How to get to it (user POV)

- Open the Tips or Plan controls inside the dashboard, or run `python3 cli.py tips`.

## Driving it with verify-token-dashboard.mjs

Preconditions:

- Fixture seeded and server running on `http://127.0.0.1:8183`.
- `node scripts/verify-token-dashboard.mjs doctor --url http://127.0.0.1:8183` exits `0`.

- **Verify endpoints.** Confirm `doctor` passes `/api/tips` and `/api/plan` with HTTP 200 JSON.
- **CLI tips check.** Confirm `verify-cli` captures `cli.py tips` output cleanly with exit code `0`.

## Gotchas

- Always bind user-reachable SQLite values with `?` parameters in `token_dashboard/db.py`.
- Keep tests 100% offline with zero telemetry.
