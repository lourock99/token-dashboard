# Security Principles: Token Dashboard

## Public Fork Hygiene

- This repository is a **public fork**. Never commit personal Claude Code JSONL transcripts, `~/.claude/token-dashboard.db` SQLite files, personal project paths, or private repository details.

## Strict Local-Only & Zero-Telemetry Invariant

- All transcript scanning, SQLite storage, HTTP serving, and unit tests must operate **fully local and offline**. Do not add telemetry, remote analytics, or outbound requests carrying user session data.

## Local Server Exposure Boundary

- Session JSONL transcripts contain private prompts, source code snippets, and file paths. Bind the local HTTP server (`token_dashboard/server.py`) to loopback (`127.0.0.1`) only so other hosts on the local network cannot read transcripts or API responses.

## SQLite & DOM Injection Prevention

- **Parameterized SQL always:** Every user-reachable value in SQLite queries must bind through `?` placeholders. Only internal, caller-controlled values (column names, placeholder counts) may be interpolated via f-strings.
- **XSS-safe rendering of transcripts:** Prompt excerpts, file paths, skill names, and tool arguments read from JSONL transcripts are untrusted strings. Escape them or assign via `textContent` when rendering in `web/`; never interpolate raw transcript strings into `innerHTML`.
- **Safe path handling:** Validate any file-open or transcript-lookup parameters against allowed scanned roots to prevent path traversal.
