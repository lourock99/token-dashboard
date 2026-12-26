# CLI scan and deduplication

The stdlib Python CLI scans JSONL transcripts into SQLite, deduplicates streaming assistant snapshots on `(session_id, message_id)`, and prints usage summaries.

## Sub-features

- `cli-scan` parses JSONL files via `python3 cli.py scan`.
- `cli-dedup` keeps only the latest snapshot per `(session_id, message_id)`.
- `cli-summaries` runs `today`, `stats`, and `tips` offline.

## How to get to it (user POV)

- Run `python3 cli.py scan`, `today`, `stats`, or `tips` with `--db` and `--projects-dir`.

## Driving it with verify-token-dashboard.mjs

Preconditions:

- Python 3 installed locally with zero extra pip dependencies.

- **Seed fixture.** Run `node scripts/verify-token-dashboard.mjs seed-fixture <tmp-dir>`.
- **Verify CLI.** Run `node scripts/verify-token-dashboard.mjs verify-cli <tmp-dir> --out /tmp/verify-evidence/token-dashboard/cli-proof.json`.
- **Confirm dedup.** Assert `actualTurns === 1`, `actualInputTokens === 800` (not `900`), `actualOutputTokens === 200` (not `210`), and `dedupVerified === true` (2 streaming snapshots share `msg-verify-1`, so only the final `500/120` snapshot counts plus the `300/80` second assistant message).

## Gotchas

- Always pass `--db` and `--projects-dir` pointing under `/tmp/` so real `~/.claude` usage data is untouched.
- Deduplicating on `uuid` instead of `(session_id, message_id)` breaks streaming-snapshot accuracy.
