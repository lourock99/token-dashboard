# Feature map

This reference lists verified CLI commands, flags, environment variables, Python modules, HTTP routes, and frontend views in `token-dashboard` at base commit `9bd7f9b`.

## CLI commands and flags

`cli.py` is the entrypoint. It uses only the Python standard library.

| Command | Action | Flags |
|---|---|---|
| `python3 cli.py scan` | Scans JSONL transcripts into SQLite and prints file, message, and tool counts | `--db`, `--projects-dir` |
| `python3 cli.py today` | Prints today's UTC session, turn, input, output, and cache token totals | `--db`, `--projects-dir` |
| `python3 cli.py stats` | Prints all-time session, turn, input, and output token totals | `--db`, `--projects-dir` |
| `python3 cli.py tips` | Prints active optimization tips from `all_tips` | `--db`, `--projects-dir` |
| `python3 cli.py dashboard` | Runs an initial scan unless skipped, starts the HTTP server, and opens the browser unless skipped | `--db`, `--projects-dir`, `--no-scan`, `--no-open` |

### Environment variables

| Variable | Default in `cli.py` | Purpose |
|---|---|---|
| `TOKEN_DASHBOARD_DB` | `~/.claude/token-dashboard.db` | SQLite cache path (overridden by `--db`) |
| `CLAUDE_PROJECTS_DIR` | `~/.claude/projects` | Transcript JSONL root directory (overridden by `--projects-dir`) |
| `HOST` | `127.0.0.1` | Bind address for the HTTP server |
| `PORT` | `8083` | Listening port for the HTTP server |

## Python modules

All core modules live under `token_dashboard/`.

| Module | Responsibility | Key symbols |
|---|---|---|
| `token_dashboard/scanner.py` | Incrementally parses Claude Code JSONL transcripts into SQLite and deduplicates streaming snapshots on `(session_id, message_id)` | `parse_record`, `scan_file`, `scan_dir`, `_evict_prior_snapshots`, `_extract_tools`, `_extract_results`, `_project_slug` |
| `token_dashboard/db.py` | Owns the SQLite schema (`files`, `messages`, `tool_calls`, `plan`, `dismissed_tips`), migrations, and read queries | `default_db_path`, `init_db`, `_migrate_add_message_id`, `connect`, `project_name_for`, `best_project_name`, `overview_totals`, `expensive_prompts`, `project_summary`, `tool_token_breakdown`, `recent_sessions`, `session_turns`, `daily_token_breakdown`, `skill_breakdown`, `model_breakdown` |
| `token_dashboard/pricing.py` | Loads `pricing.json`, computes API-equivalent costs with tier fallback (`opus`, `sonnet`, `haiku`), and reads or updates the selected plan | `load_pricing`, `_tier_from_name`, `cost_for`, `get_plan`, `set_plan`, `format_for_user` |
| `token_dashboard/tips.py` | Generates rule-based optimization tips and tracks dismissals in `dismissed_tips` | `dismiss_tip`, `cache_discipline_tips`, `repeated_target_tips`, `right_size_tips`, `outlier_tips`, `all_tips` |
| `token_dashboard/skills.py` | Scans skill catalogs under `~/.claude/{skills,scheduled-tasks,plugins}/` with a 60-second cache to estimate `tokens_per_call` | `_slugs_for`, `scan_catalog`, `cached_catalog`, `tokens_for` |
| `token_dashboard/server.py` | Serves static assets under `web/`, JSON and SSE API endpoints, and a 30-second background scan loop | `build_handler`, `_locked_scan`, `_serve_static`, `_scan_loop`, `run` |

`pricing.json` defines `models` (`claude-opus-4-7`, `claude-opus-4-6`, `claude-sonnet-4-6`, `claude-haiku-4-5`), `tier_fallback` (`opus`, `sonnet`, `haiku`), and `plans` (`api`, `pro`, `max`, `max-20x`).

## Local HTTP API

`token_dashboard/server.py` implements `do_GET`, `do_HEAD` (delegated to `do_GET`), and `do_POST` on `http.server.ThreadingHTTPServer`.

| Method | Path | Behavior |
|---|---|---|
| `GET` | `/`, `/index.html`, `/web/*` | Serves static files from `web/` |
| `GET` | `/api/overview` | Returns aggregate totals and `cost_usd` |
| `GET` | `/api/prompts` | Returns expensive prompts (`limit` clamped to `1000`, `sort`) with estimated cost |
| `GET` | `/api/projects` | Returns per-project token summaries |
| `GET` | `/api/tools` | Returns tool call counts and result tokens |
| `GET` | `/api/sessions` | Returns recent sessions (`limit` clamped to `1000`) |
| `GET` | `/api/sessions/<id>` | Returns ordered turns for one session |
| `GET` | `/api/daily` | Returns daily token breakdowns |
| `GET` | `/api/skills` | Returns skill invocation counts merged with `tokens_per_call` |
| `GET` | `/api/by-model` | Returns per-model totals with `cost_usd` and `cost_estimated` |
| `GET` | `/api/tips` | Returns active tips |
| `GET` | `/api/plan` | Returns the active plan and loaded `pricing.json` data |
| `GET` | `/api/scan` | Runs a locked incremental scan and returns scan counts |
| `GET` | `/api/stream` | Streams Server-Sent Events when background scans find new messages |
| `POST` | `/api/plan` | Persists the selected plan (`MAX_POST_BYTES` is `1_000_000`) |
| `POST` | `/api/tips/dismiss` | Records a dismissed tip key |

## Frontend routes

`web/` uses plain JavaScript with no build step and loads `web/echarts.min.js`. Route modules live under `web/routes/`.

- `web/routes/overview.js` fetches `/api/overview`, `/api/projects`, `/api/sessions?limit=10`, `/api/tools`, `/api/daily`, and `/api/by-model`.
- `web/routes/projects.js` fetches `/api/projects`.
- `web/routes/prompts.js` fetches `/api/prompts?limit=100&sort=...`.
- `web/routes/sessions.js` fetches `/api/sessions?limit=100` and `/api/sessions/<id>`.
- `web/routes/skills.js` fetches `/api/skills`.
- `web/routes/tips.js` fetches `/api/tips` and posts to `/api/tips/dismiss`.
- `web/routes/settings.js` fetches and posts `/api/plan`.

## Verification

Run `python3 -m unittest discover -s tests`. All tests run offline with no third-party packages.
