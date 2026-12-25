# AGENTS.md — {{brand}}

This app was scaffolded with **okship** and is audit-ready out of the box.

## Operating Commands
- `okship status --json` — inspect current state and resources
- `okship doctor --json` — check credentials (never values) and live health
- `okship deploy --prod --json` — deploy to Vercel (pauses at human confirm gate on first prod deploy)
- `okship audit --url https://{{domain}} --json` — verify security, SEO, AI discoverability, and compliance
- `okship launch --url https://{{domain}} --json` — submit sitemap to IndexNow

## Hard Rules
- Never commit secrets or `.okship/`.
- Never ask the user to paste API tokens into chat — use `okship connect <provider> --json`.
- Keep `/privacy`, `/terms`, `/refund`, `/llms.txt`, and `/robots.txt` (allowing AI search crawlers) intact.
