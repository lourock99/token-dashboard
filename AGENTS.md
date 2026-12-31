# Token Dashboard

Local offline dashboard for Claude Code token usage, costs, and session history (`~/.claude/projects/` -> `~/.claude/token-dashboard.db`).

- Principles, context, and feature map: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md`, `docs/KNOWN_LIMITATIONS.md`, `docs/FEATURE-MAP.md`, `docs/inspiration.md`.

## Commands
```bash
python3 -m unittest discover tests   # must stay completely offline
python3 cli.py                       # scan transcripts and launch local dashboard
```

## Non-Obvious Invariants
- **Zero deps & offline:** Stdlib Python only (zero `pip install` dependencies), zero frontend build step, zero telemetry or remote calls for user data. Justify any new dependency before proposing it.
- **Streaming-snapshot dedup key:** Deduplicate `messages` on `(session_id, message_id)`, not `uuid` (`scanner._evict_prior_snapshots` / `db._migrate_add_message_id`).
- **Known gap:** Skills `tokens_per_call` populates only for `~/.claude/{skills,scheduled-tasks,plugins}/`; project-local and subagent skills report counts only.
