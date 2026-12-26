---
name: verify-token-dashboard
description: "Drive and verify Token Dashboard (offline stdlib Python CLI and HTTP/SSE dashboard on 127.0.0.1:8183) using synthetic JSONL transcripts. Use before shipping scanner, DB, API, or web UI changes."
disable-model-invocation: true
---

# Verify Token Dashboard

Tests the offline CLI, streaming-snapshot deduplication, JSON/SSE HTTP API, and static web UI against an isolated temp directory so `~/.claude/token-dashboard.db` and `~/.claude/projects/` are never modified.

## Launch

Seed a synthetic transcript fixture under `/tmp/` (includes two streaming snapshots sharing `(session_id, message_id)` plus one second turn) and start the dashboard server on port `8183`:

```bash
export VERIFY_DIR="$(mktemp -d /tmp/token-dash-verify-XXXXXX)"
node scripts/verify-token-dashboard.mjs seed-fixture "${VERIFY_DIR}"
HOST=127.0.0.1 PORT=8183 python3 cli.py dashboard \
  --db "${VERIFY_DIR}/verify.db" \
  --projects-dir "${VERIFY_DIR}/projects" \
  --no-open --no-scan > "${VERIFY_DIR}/server.log" 2>&1 &
export VERIFY_PID=$!
```

Ready means `node scripts/verify-token-dashboard.mjs doctor --url http://127.0.0.1:8183` exits `0`.

## Doctor

Read-only check verifying `/`, `/api/overview`, `/api/projects`, `/api/sessions`, `/api/tips`, and `/api/plan`:

```bash
node scripts/verify-token-dashboard.mjs doctor --url http://127.0.0.1:8183
```

## Drive

Verify CLI outputs and streaming deduplication (`turns === 2`, not `3`), then drive the web UI with Playwright:

```bash
node scripts/verify-token-dashboard.mjs verify-cli "${VERIFY_DIR}" \
  --out /tmp/verify-evidence/token-dashboard/cli-proof.json
node scripts/verify-token-dashboard.mjs run "${VERIFY_DIR}/journey.json" \
  --url http://127.0.0.1:8183 \
  --evidence-dir /tmp/verify-evidence/token-dashboard
```

See `./features/README.md` for per-feature journeys.

## Evidence

Save proof artifacts under `/tmp/verify-evidence/token-dashboard/`:
- `cli-proof.json` confirming `today`, `stats`, `tips`, and `dedupVerified: true`.
- `.aria.txt` snapshots, `.png` screenshots, and `transcript.json`.

## Cleanup

Stop only the exact PID you started and delete `${VERIFY_DIR}`. Keep `/tmp/verify-evidence/token-dashboard/` intact:

```bash
kill "${VERIFY_PID}" 2>/dev/null || true
rm -rf "${VERIFY_DIR}"
ls -la /tmp/verify-evidence/token-dashboard
```

## Helpers

- `scripts/verify-token-dashboard.mjs` (executable): `seed-fixture`, `verify-cli`, `doctor`, `run`.
- `scripts/test-verify-token-dashboard.mjs`: unit tests (`node --test scripts/test-verify-token-dashboard.mjs`).

## Feature Map

See [features/README.md](./features/README.md) for the maintained user-facing feature journeys.
