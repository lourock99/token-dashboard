# Dashboard overview

The overview dashboard serves static assets from `web/` alongside JSON totals from `/api/overview` and live Server-Sent Events on `/api/stream`.

## Sub-features

- `overview-cards` displays total sessions, turns, input/output tokens, and cache counts at `/`.
- `sse-stream` pushes scan updates over `/api/stream`.

## How to get to it (user POV)

- Run `python3 cli.py dashboard --no-open` and open `http://127.0.0.1:8083/` (or `:8183` during verification).

## Driving it with verify-token-dashboard.mjs

Preconditions:

- Fixture seeded and server running on `http://127.0.0.1:8183`.
- `node scripts/verify-token-dashboard.mjs doctor --url http://127.0.0.1:8183` exits `0`.

- **Load overview.** `goto` `/`, wait `500ms`, capture `snapshot` and `screenshot` named `01-overview`.
- **Confirm zero errors.** Require `pageErrors === 0` in `transcript.json`.

## Gotchas

- `cli.py dashboard` defaults to port `8083` on `127.0.0.1`; pass `PORT=8183` for isolated verification runs.
- Keep zero external network calls or frontend build steps.
