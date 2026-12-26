---
name: verify
description: "Verify changes to the local token dashboard scanner, SQLite layer, HTTP/SSE server, or static web UI using offline unit tests and compile checks. Use before shipping code changes, not for docs alone."
user-invocable: true
---

Run everything from the repository root. Zero external Python dependencies and no frontend build step.

1. Run checks:
   - Offline unit tests: `python3 -m unittest discover tests -v`
   - Python compile check: `python3 -m py_compile cli.py token_dashboard/*.py`
2. Check edge cases and guardrails:
   - Malformed or partial JSONL transcript lines and empty database cold starts.
   - Duplicate streaming snapshots (preserve the `(session_id, message_id)` deduplication key).
   - SSE `/api/stream` client disconnect and reconnect behavior.
   - Guardrails: keep tests and runtime 100% offline/local (no telemetry or remote network calls), keep zero third-party pip packages and no frontend build step, and pass all user-reachable SQLite values through `?` parameter binding.
3. Report exactly what you ran and what it showed, including the exact error if any test or check failed.

For scripted offline CLI and browser verification against synthetic fixtures, see `.agents/skills/verify-token-dashboard/SKILL.md`.
