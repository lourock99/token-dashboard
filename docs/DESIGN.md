# Design Principles: Token Dashboard

## Visual Theme & Live Tokens (`web/style.css`)

Dark developer observability aesthetic optimized for high information density without visual clutter:

- **Surfaces & Borders:** `--bg` `#0A0E14`, `--panel` `#0F1419`, `--panel-2` `#131922`, `--border` `#1F2630`, `--border-2` `#283040`.
- **Text:** `--text` `#E6EDF3`, `--muted` `#8B98A6`, `--muted-2` `#5A6573`.
- **Accents:** `--accent` `#4A9EFF`, `--accent-2` `#7C5CFF`.
- **Semantic Status:** `--good` `#3FB68B`, `--warn` `#E8A23B`, `--bad` `#E5484D`.
- **Typography:** `--sans` `Inter, system-ui, -apple-system, 'Segoe UI', sans-serif` (13px base, `cv11`/`ss01`); `--mono` `'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace` for metrics, paths, and SQL/tool identifiers.

## Data Visualization & Frontend Architecture

- **Zero-build vanilla JS:** Static assets under `web/` (`app.js`, `charts.js`, `echarts.min.js`, `routes/`), hash-based routing, and SSE live refresh.
- **High-signal charts:** Every ECharts chart should answer one concrete cost, cache, or latency question with clear units, tooltips, and tabular numeric alignment.
- **Consistent small modules:** Keep JS and Python files focused (split past ~400 lines or three concerns).
- **Accessible legibility:** Maintain strong contrast on dark panels, avoid conveying state solely through color, and keep tables sortable/scannable on narrow windows.
