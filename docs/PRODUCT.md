# Product Principles: Token Dashboard

## Purpose

A zero-dependency, cross-platform local observability dashboard for Claude Code token usage, API-equivalent costs, cache efficiency, prompt drills, and session history. It turns raw JSONL session logs in `~/.claude/projects/` into actionable cost and workflow insights with zero data leaving the user's machine.

## Core Surfaces (7 Hash-Routed Tabs)

- **Overview:** Aggregate spend, cache savings, model breakdown, tool usage, and recent sessions.
- **Prompts:** Expensive-prompt drill-down highlighting large tool results and repeated reads.
- **Sessions:** Chronological session history and per-session transcript metrics.
- **Projects:** Cross-project token and cost comparisons.
- **Skills:** Invocation counts (and `tokens_per_call` for `~/.claude/{skills,scheduled-tasks,plugins}/`).
- **Tips:** Rule-based optimization hints grounded in measured transcript patterns.
- **Settings:** Local configuration and pricing management (`pricing.json`).

## Product Outcomes

- Instant local setup (`python3 cli.py`, no `pip install`, no Node.js, no build step) on macOS, Windows, and Linux.
- Fast incremental scanning tracked by file `mtime` and byte offset in SQLite (`~/.claude/token-dashboard.db`).
- Accurate token attribution via streaming-snapshot deduplication on `(session_id, message_id)`.
- Live UI updates over local SSE (`/api/stream`).

## Explicit Non-Goals

- No cloud backend, user accounts, telemetry, or remote analytics calls.
- No third-party Python dependencies or frontend bundler unless strongly justified.
- Not a transcript editor or session-replay control plane.
