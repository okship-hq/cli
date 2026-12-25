# okship Protocol Quick Reference

- Schema version: `okship: "1"`
- Envelope fields: `status`, `command`, `run_id`, `data`, `gate`, `next`, `warnings`, `error`, `meta`
- JSON Schemas: `https://okship.vyrakit.com/schema/v1/{envelope,gate,mandate,entitlement,state,audit}.json`
- OpenAPI: `https://okship.vyrakit.com/openapi.json`
- A2A Agent Card: `https://okship.vyrakit.com/.well-known/agent-card.json`
- MCP metadata: `https://okship.vyrakit.com/.well-known/mcp.json`
- Official MCP Registry name: `io.github.okship-hq/okship`

## Self-Discovery Commands
```bash
okship schema --json
okship schema deploy --json
okship explain E_VERCEL_TOKEN_MISSING --json
okship billing --json
```
