# Token Dashboard

Local dashboard for Claude Code token usage, costs, and session history. Incrementally scans `~/.claude/projects/<project-slug>/<session-id>.jsonl` into `~/.claude/token-dashboard.db` (SQLite) and serves `/api/*`, SSE `/api/stream`, and the static vanilla-JS + ECharts UI (`web/`) across macOS, Windows, and Linux.

## Commands

```bash
python3 -m unittest discover tests   # offline unit test suite
python3 cli.py                       # scan transcripts and launch local dashboard
```

## Reference Docs

- Principles: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md`
- Limitations & context: `docs/KNOWN_LIMITATIONS.md`, `docs/inspiration.md`

## Non-Obvious Invariants

- **Fully local & offline:** No telemetry, no remote calls for user data, and tests must run completely offline.
- **Stdlib only:** Zero `pip install` dependencies and zero frontend build step. Justify any new dependency before proposing it.
- **SQLite parameter binding always:** Pass all user-reachable values through `?` placeholders. Only internal, caller-controlled identifiers (column names, placeholder counts) may be interpolated.
- **Streaming-snapshot dedup:** `(session_id, message_id)` is the dedup key in `messages`, not `uuid` (see `scanner._evict_prior_snapshots` and `db._migrate_add_message_id`).
- **Small focused modules:** Split any file that grows past ~400 lines or takes on three distinct concerns.
- **Known gap:** Skills `tokens_per_call` populates only for `~/.claude/{skills,scheduled-tasks,plugins}/`; project-local and subagent skills show counts only.
