# Sessions and projects

Projects and sessions summarize token usage by repo slug and let the user inspect individual session turns and tool calls.

## Sub-features

- `projects-summary` serves grouped project totals from `/api/projects`.
- `sessions-list` serves recent sessions from `/api/sessions`.

## How to get to it (user POV)

- Switch to the Projects or Sessions tabs inside the local web dashboard at `/`.

## Driving it with verify-token-dashboard.mjs

Preconditions:

- Fixture seeded and server running on `http://127.0.0.1:8183`.
- `node scripts/verify-token-dashboard.mjs doctor --url http://127.0.0.1:8183` exits `0`.

- **Verify API payloads.** Confirm `doctor` passes `/api/projects` and `/api/sessions` with HTTP 200 JSON.
- **Inspect UI.** Click the Projects or Sessions view in the dashboard and capture `screenshot`.

## Gotchas

- Skills `tokens_per_call` populates only for `~/.claude/{skills,scheduled-tasks,plugins}/`; project-local skills report counts only.
