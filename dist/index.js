#!/usr/bin/env node
// packages/cli/src/index.ts
import { Command } from "commander";

// packages/protocol/dist/exit-codes.js
var EXIT_CODES = {
  OK: 0,
  INTERNAL: 1,
  INVALID_INPUT: 10,
  NOT_INITIALIZED: 11,
  PRECONDITION_FAILED: 12,
  NEEDS_HUMAN_AUTH: 20,
  NEEDS_HUMAN_PAYMENT: 21,
  NEEDS_HUMAN_CONFIRM: 22,
  NEEDS_HUMAN_INPUT: 23,
  PROVIDER_UNAVAILABLE: 30,
  PROVIDER_REJECTED: 31,
  MANDATE_EXCEEDED: 40,
  ENTITLEMENT_REQUIRED: 41
};
var EXIT_CODE_TABLE = [
  {
    code: EXIT_CODES.OK,
    name: "OK",
    description: "Command succeeded.",
    agentAction: "Continue with commands listed in next[] where auto=true."
  },
  {
    code: EXIT_CODES.INTERNAL,
    name: "INTERNAL",
    description: "Unexpected internal error.",
    agentAction: "Run okship explain <code> and report details without exposing secrets."
  },
  {
    code: EXIT_CODES.INVALID_INPUT,
    name: "INVALID_INPUT",
    description: "Invalid arguments, flags, or configuration.",
    agentAction: "Read error.fix, correct the input, and retry."
  },
  {
    code: EXIT_CODES.NOT_INITIALIZED,
    name: "NOT_INITIALIZED",
    description: "Current directory is not an okship project (.okship/state.json missing).",
    agentAction: "Run okship init <slug> --json first."
  },
  {
    code: EXIT_CODES.PRECONDITION_FAILED,
    name: "PRECONDITION_FAILED",
    description: "Required environment or dependency check failed.",
    agentAction: "Run okship doctor --json to inspect and fix missing prerequisites."
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    name: "NEEDS_HUMAN_AUTH",
    description: "Authentication or token capture requires a human browser action.",
    agentAction: "STOP and show gate.url to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm they opened/completed it. Never ask for secrets in chat."
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_PAYMENT,
    name: "NEEDS_HUMAN_PAYMENT",
    description: "Payment or checkout approval required (reserved for post-beta).",
    agentAction: "STOP and show gate.url to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm before polling."
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_CONFIRM,
    name: "NEEDS_HUMAN_CONFIRM",
    description: "Irreversible or production action requires human confirmation.",
    agentAction: "STOP and show gate.url and summary to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm before polling."
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_INPUT,
    name: "NEEDS_HUMAN_INPUT",
    description: "Human input required (e.g. brand name, domain choice, DNS manual step).",
    agentAction: "Present gate.url or prompt the user for the missing decision, then retry."
  },
  {
    code: EXIT_CODES.PROVIDER_UNAVAILABLE,
    name: "PROVIDER_UNAVAILABLE",
    description: "External provider temporarily unavailable or rate-limited.",
    agentAction: "Back off for retry_after_s seconds and retry."
  },
  {
    code: EXIT_CODES.PROVIDER_REJECTED,
    name: "PROVIDER_REJECTED",
    description: "External provider rejected the request.",
    agentAction: "Read error.provider_message and error.fix, adjust configuration, and retry."
  },
  {
    code: EXIT_CODES.MANDATE_EXCEEDED,
    name: "MANDATE_EXCEEDED",
    description: "Action exceeds pre-authorized spending mandate (reserved for post-beta).",
    agentAction: "Ask the human to raise or renew the mandate, or choose a lower-cost option."
  },
  {
    code: EXIT_CODES.ENTITLEMENT_REQUIRED,
    name: "ENTITLEMENT_REQUIRED",
    description: "Feature requires a higher plan or entitlement (reserved for post-beta).",
    agentAction: "Inform the human and link to pricing or waitlist."
  }
];

// packages/protocol/dist/errors.js
var DOCS_BASE = "https://okship.vyrakit.com/errors";
var ERROR_CODES = {
  E_INPUT_INVALID_SLUG: {
    code: "E_INPUT_INVALID_SLUG",
    title: "Invalid project slug",
    fix: "Use lowercase letters, numbers, and hyphens only (2-48 chars, must start and end with alphanumeric).",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_INVALID_SLUG`
  },
  E_INPUT_INVALID_URL: {
    code: "E_INPUT_INVALID_URL",
    title: "Invalid URL",
    fix: "Provide a valid public http:// or https:// URL.",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_INVALID_URL`
  },
  E_INPUT_INVALID_DOMAIN: {
    code: "E_INPUT_INVALID_DOMAIN",
    title: "Invalid domain name",
    fix: "Pass a bare hostname such as app.example.com without protocol or path.",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_INVALID_DOMAIN`
  },
  E_INPUT_UNKNOWN_PROVIDER: {
    code: "E_INPUT_UNKNOWN_PROVIDER",
    title: "Unsupported provider",
    fix: "Supported providers in v1 are: github, vercel, cloudflare.",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_UNKNOWN_PROVIDER`
  },
  E_INPUT_UNKNOWN_ERROR: {
    code: "E_INPUT_UNKNOWN_ERROR",
    title: "Unknown error code",
    fix: "Run okship schema --json or visit https://okship.vyrakit.com/docs/errors to list valid error codes.",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_UNKNOWN_ERROR`
  },
  E_PROJECT_NOT_INITIALIZED: {
    code: "E_PROJECT_NOT_INITIALIZED",
    title: "Project not initialized",
    fix: "Run okship init <slug> --json in an empty directory or target project root.",
    exit_code: EXIT_CODES.NOT_INITIALIZED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PROJECT_NOT_INITIALIZED`
  },
  E_PROJECT_ALREADY_EXISTS: {
    code: "E_PROJECT_ALREADY_EXISTS",
    title: "Target directory already initialized",
    fix: "Run okship status --json to inspect the existing project, or pick a different slug/directory.",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PROJECT_ALREADY_EXISTS`
  },
  E_PRECONDITION_FAILED: {
    code: "E_PRECONDITION_FAILED",
    title: "Precondition check failed",
    fix: "Run okship doctor --json and resolve every check marked pass=false.",
    exit_code: EXIT_CODES.PRECONDITION_FAILED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PRECONDITION_FAILED`
  },
  E_VERCEL_TOKEN_MISSING: {
    code: "E_VERCEL_TOKEN_MISSING",
    title: "Vercel credentials not connected",
    fix: "Run okship connect vercel --json so the human can authorize Vercel via the localhost gate form.",
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_VERCEL_TOKEN_MISSING`
  },
  E_GITHUB_TOKEN_MISSING: {
    code: "E_GITHUB_TOKEN_MISSING",
    title: "GitHub credentials not connected",
    fix: "Run okship connect github --json so the human can authorize GitHub via Device Flow or the localhost gate form.",
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_GITHUB_TOKEN_MISSING`
  },
  E_CLOUDFLARE_TOKEN_MISSING: {
    code: "E_CLOUDFLARE_TOKEN_MISSING",
    title: "Cloudflare credentials not connected",
    fix: "Run okship connect cloudflare --json so the human can enter a DNS-scoped API token in the localhost gate form.",
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_CLOUDFLARE_TOKEN_MISSING`
  },
  E_GATE_NOT_FOUND: {
    code: "E_GATE_NOT_FOUND",
    title: "Gate not found",
    fix: "Run okship gates --json to list active gates and their IDs.",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_GATE_NOT_FOUND`
  },
  E_GATE_DENIED: {
    code: "E_GATE_DENIED",
    title: "Gate denied by human",
    fix: "Respect the denial. Explain the impact and ask the user how they would like to proceed.",
    exit_code: EXIT_CODES.NEEDS_HUMAN_CONFIRM,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_GATE_DENIED`
  },
  E_GATE_EXPIRED: {
    code: "E_GATE_EXPIRED",
    title: "Gate timed out or expired",
    fix: "Re-run the original command to open a fresh approval gate and share the new URL with the user.",
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_GATE_EXPIRED`
  },
  E_PROVIDER_UNAVAILABLE: {
    code: "E_PROVIDER_UNAVAILABLE",
    title: "Provider temporarily unavailable",
    fix: "Wait retry_after_s seconds and retry the command. Commands are idempotent.",
    exit_code: EXIT_CODES.PROVIDER_UNAVAILABLE,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_PROVIDER_UNAVAILABLE`
  },
  E_PROVIDER_REJECTED: {
    code: "E_PROVIDER_REJECTED",
    title: "Provider rejected the request",
    fix: "Inspect error.provider_message, fix the configuration or token scope, and retry.",
    exit_code: EXIT_CODES.PROVIDER_REJECTED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PROVIDER_REJECTED`
  },
  E_DNS_NOT_PROPAGATED: {
    code: "E_DNS_NOT_PROPAGATED",
    title: "DNS records not propagated yet",
    fix: "Ensure the instructed A/CNAME records exist at your DNS provider, wait a few minutes, and retry domain add.",
    exit_code: EXIT_CODES.NEEDS_HUMAN_INPUT,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_DNS_NOT_PROPAGATED`
  },
  E_AUDIT_SSRF_BLOCKED: {
    code: "E_AUDIT_SSRF_BLOCKED",
    title: "URL blocked by SSRF guard",
    fix: "Only public internet hostnames are allowed. Private, loopback, link-local, and metadata IPs are rejected.",
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_AUDIT_SSRF_BLOCKED`
  },
  E_AUDIT_FETCH_FAILED: {
    code: "E_AUDIT_FETCH_FAILED",
    title: "Audit target unreachable",
    fix: "Confirm the site is live and reachable over HTTPS, then retry okship audit.",
    exit_code: EXIT_CODES.PROVIDER_UNAVAILABLE,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_AUDIT_FETCH_FAILED`
  },
  E_AUDIT_FAILED: {
    code: "E_AUDIT_FAILED",
    title: "Audit score below threshold",
    fix: "Fix each failed check using its fix field in data.checks and re-run okship audit --json.",
    exit_code: EXIT_CODES.PRECONDITION_FAILED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_AUDIT_FAILED`
  },
  E_CLOUD_NOT_LOGGED_IN: {
    code: "E_CLOUD_NOT_LOGGED_IN",
    title: "Not signed in to okship cloud",
    fix: "Run okship login --json for optional phone approvals and receipts, or continue using local gates.",
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_CLOUD_NOT_LOGGED_IN`
  },
  E_INTERNAL_ERROR: {
    code: "E_INTERNAL_ERROR",
    title: "Unexpected internal error",
    fix: "Re-run with --verbose to inspect stderr diagnostics or open an issue at https://github.com/okship-hq/okship/issues.",
    exit_code: EXIT_CODES.INTERNAL,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INTERNAL_ERROR`
  }
};
function getErrorDef(code) {
  return ERROR_CODES[code];
}
var ERROR_CODE_LIST = Object.values(ERROR_CODES);

// packages/protocol/dist/schemas.js
import { z } from "zod";
var PROTOCOL_VERSION = "1";
var EnvelopeStatusSchema = z.enum([
  "ok",
  "needs_human",
  "failed",
  "in_progress"
]);
var NextActionSchema = z.object({
  cmd: z.string().min(1),
  why: z.string().min(1),
  auto: z.boolean().default(true)
});
var GateTypeSchema = z.enum(["auth", "confirm", "input", "payment"]);
var GateRiskSchema = z.enum(["low", "medium", "high"]);
var GateStatusSchema = z.enum([
  "pending",
  "approved",
  "denied",
  "expired"
]);
var GateSchema = z.object({
  id: z.string().min(1),
  type: GateTypeSchema,
  provider: z.string().min(1),
  title: z.string().min(1),
  reason: z.string().min(1),
  risk: GateRiskSchema,
  status: GateStatusSchema.default("pending"),
  url: z.string().url().optional(),
  cloud_url: z.string().url().optional(),
  user_code: z.string().optional(),
  expires_at: z.string().datetime(),
  wait_cmd: z.string().min(1),
  resume_cmd: z.string().min(1),
  agent_instruction: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()).optional()
});
var MandateSchema = z.object({
  mandate_id: z.string().min(1),
  scopes: z.array(z.string().min(1)),
  max_usd: z.number().nonnegative(),
  period: z.enum(["day", "week", "month", "once"]),
  expires_at: z.string().datetime(),
  spent_usd: z.number().nonnegative().default(0),
  signed_by: z.string().min(1)
});
var EntitlementSchema = z.object({
  plan: z.enum(["free", "pro", "team"]).default("free"),
  features: z.array(z.string()),
  limits: z.object({
    daily_remote_audits: z.number().int().nonnegative(),
    cloud_devices: z.number().int().nonnegative(),
    receipt_retention_days: z.number().int().nonnegative()
  })
});
var ErrorPayloadSchema = z.object({
  code: z.string().min(1),
  title: z.string().min(1),
  message: z.string().min(1),
  fix: z.string().min(1),
  retryable: z.boolean(),
  retry_after_s: z.number().int().positive().optional(),
  provider_message: z.string().optional(),
  docs_url: z.string().url()
});
var EnvelopeMetaSchema = z.object({
  duration_ms: z.number().nonnegative(),
  cli_version: z.string().min(1),
  dry_run: z.boolean()
});
var EnvelopeSchema = z.object({
  okship: z.literal(PROTOCOL_VERSION),
  status: EnvelopeStatusSchema,
  command: z.string().min(1),
  run_id: z.string().min(1),
  data: z.record(z.string(), z.unknown()).nullable(),
  gate: GateSchema.nullable(),
  next: z.array(NextActionSchema),
  warnings: z.array(z.string()),
  error: ErrorPayloadSchema.nullable(),
  meta: EnvelopeMetaSchema
});
var StepStateSchema = z.enum([
  "pending",
  "in_progress",
  "done",
  "failed",
  "skipped"
]);
var StateGateRefSchema = z.object({
  id: z.string().min(1),
  type: GateTypeSchema,
  provider: z.string().min(1),
  status: GateStatusSchema,
  action: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  url: z.string().optional(),
  cloud_url: z.string().optional(),
  expires_at: z.string().datetime(),
  updated_at: z.string().datetime()
});
var ProjectStateSchema = z.object({
  okship: z.literal(PROTOCOL_VERSION),
  project: z.string().min(1),
  brand: z.string().min(1).optional(),
  template: z.string().default("next-saas"),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  steps: z.record(z.string(), StepStateSchema),
  resources: z.object({
    github_repo: z.string().nullable().default(null),
    vercel_project_id: z.string().nullable().default(null),
    vercel_url: z.string().nullable().default(null),
    domain: z.string().nullable().default(null),
    indexnow_key: z.string().nullable().default(null)
  }),
  gates: z.array(StateGateRefSchema).default([]),
  last_run_id: z.string().nullable().default(null),
  pending_resume: z.object({
    command: z.string(),
    args: z.record(z.string(), z.unknown()).default({})
  }).nullable().default(null)
});
var AuditCategorySchema = z.enum([
  "security",
  "seo",
  "ai_discovery",
  "social",
  "compliance",
  "performance"
]);
var AuditCheckSchema = z.object({
  id: z.string().min(1),
  category: AuditCategorySchema,
  title: z.string().min(1),
  weight: z.number().nonnegative(),
  earned: z.number().nonnegative(),
  pass: z.boolean(),
  evidence: z.string(),
  fix: z.string(),
  autofix_available: z.boolean().default(false)
});
var AuditResultSchema = z.object({
  url: z.string().url(),
  final_url: z.string().url(),
  checked_at: z.string().datetime(),
  score: z.number().min(0).max(100),
  grade: z.enum(["A", "B", "C", "D", "F"]),
  category_scores: z.record(AuditCategorySchema, z.object({ earned: z.number(), possible: z.number() })),
  checks: z.array(AuditCheckSchema),
  summary: z.string(),
  duration_ms: z.number().nonnegative()
});
var NdjsonEventSchema = z.object({
  event: z.enum([
    "run.start",
    "step.start",
    "step.progress",
    "step.done",
    "step.failed",
    "gate.opened",
    "gate.resolved",
    "run.done"
  ]),
  ts: z.string().datetime(),
  run_id: z.string().min(1),
  step: z.string().optional(),
  message: z.string().optional(),
  data: z.record(z.string(), z.unknown()).optional()
});
var CommandSpecSchema = z.object({
  name: z.string(),
  summary: z.string(),
  mutates_remote: z.boolean(),
  possible_gates: z.array(GateTypeSchema),
  args: z.array(z.object({
    name: z.string(),
    description: z.string(),
    required: z.boolean()
  })),
  flags: z.array(z.object({
    flag: z.string(),
    description: z.string()
  }))
});
var COMMAND_SPECS = [
  {
    name: "init",
    summary: "Scaffold a new audit-ready project (minimal, full saas, or ai-saas stack) with AGENTS.md, SKILL.md, llms.txt, legal stubs, and .okship/state.json.",
    mutates_remote: false,
    possible_gates: ["input"],
    args: [{ name: "slug", description: "Project directory slug (lowercase alphanumeric and hyphens).", required: true }],
    flags: [
      { flag: "--template <name>", description: "Starter template name (default: next-saas)." },
      { flag: "--brand <name>", description: "Human-readable brand name." },
      { flag: "--domain <domain>", description: "Intended production domain." },
      { flag: "--stack <preset>", description: "Preset stack: minimal | saas | ai-saas (default: minimal)." },
      { flag: "--theme <name>", description: "UI theme: obsidian | alabaster | terminal (default: obsidian)." },
      { flag: "--provider <name>", description: "Billing provider: stripe | lemonsqueezy | paddle | creem (default: stripe)." }
    ]
  },
  {
    name: "add",
    summary: "Add modular SaaS capabilities (ui, db, auth, billing, email, blog, credits, ai, admin) idempotently to the current project. Free during beta.",
    mutates_remote: false,
    possible_gates: ["input"],
    args: [{ name: "module", description: "Module name: ui | db | auth | billing | email | blog | credits | ai | admin.", required: true }],
    flags: [
      { flag: "--provider <name>", description: "For billing: stripe | lemonsqueezy | paddle | creem (default: stripe)." },
      { flag: "--theme <name>", description: "For ui: obsidian | alabaster | terminal (default: obsidian)." },
      { flag: "--force", description: "Overwrite conflicting user files instead of creating .okship sidecar files." }
    ]
  },
  {
    name: "doctor",
    summary: "Check Node/git versions, workspace hygiene, credential presence (never values), provider reachability, and live health.",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: [{ flag: "--url <url>", description: "Optional deployed URL to health-check." }]
  },
  {
    name: "plan",
    summary: "Preview every step, external resource mutation, required human gates, and estimated cost ($0 in beta).",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: "connect",
    summary: "Connect github, vercel, cloudflare, stripe, or neon via localhost ephemeral gate form. Stores secrets in OS keychain.",
    mutates_remote: false,
    possible_gates: ["auth"],
    args: [{ name: "provider", description: "Provider name: github | vercel | cloudflare | stripe | neon.", required: true }],
    flags: [{ flag: "--no-open", description: "Do not automatically open the user browser." }]
  },
  {
    name: "deploy",
    summary: "Idempotently create/reuse GitHub repo and Vercel project, sync env vars, deploy, and verify HTTPS + /api/health.",
    mutates_remote: true,
    possible_gates: ["auth", "confirm"],
    args: [],
    flags: [
      { flag: "--prod", description: "Deploy to production (triggers confirm gate on first prod deploy unless approved)." },
      { flag: "--skip-github", description: "Skip creating/pushing a GitHub repository." }
    ]
  },
  {
    name: "domain add",
    summary: "Attach a custom domain to Vercel and auto-configure DNS when possible, otherwise return exact A/CNAME instructions.",
    mutates_remote: true,
    possible_gates: ["auth", "confirm", "input"],
    args: [{ name: "domain", description: "Bare hostname such as app.example.com.", required: true }],
    flags: []
  },
  {
    name: "audit",
    summary: "Run deterministic zero-LLM checks across security, SEO, AI discoverability, social cards, compliance, and performance.",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: [
      { flag: "--url <url>", description: "Public URL to audit (defaults to deployed Vercel/domain URL)." },
      { flag: "--min-score <n>", description: "Fail with exit 12 if score is below n." }
    ]
  },
  {
    name: "launch",
    summary: "Submit sitemap URLs to IndexNow and generate launch copy pack for X, Show HN, Reddit, and MCP/Skills directories.",
    mutates_remote: true,
    possible_gates: ["confirm"],
    args: [],
    flags: [{ flag: "--url <url>", description: "Public base URL to submit." }]
  },
  {
    name: "gates",
    summary: "List all local and cloud gates recorded for this project.",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: "wait",
    summary: "Block until a human resolves the specified gate (SSE/poll).",
    mutates_remote: false,
    possible_gates: ["auth", "confirm", "input"],
    args: [{ name: "gate_id", description: "Gate identifier returned in gate.id.", required: true }],
    flags: [{ flag: "--timeout <seconds>", description: "Maximum wait time in seconds (default: 900)." }]
  },
  {
    name: "resume",
    summary: "Resume the interrupted command stored in .okship/state.json after gate approval.",
    mutates_remote: true,
    possible_gates: ["auth", "confirm"],
    args: [],
    flags: []
  },
  {
    name: "status",
    summary: "Return current project state, resources, pending gates, and plan entitlement.",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: "schema",
    summary: "Self-describe commands, JSON Schemas, exit codes, and error registry.",
    mutates_remote: false,
    possible_gates: [],
    args: [{ name: "command", description: "Optional command name to inspect.", required: false }],
    flags: []
  },
  {
    name: "explain",
    summary: "Explain an error code or exit code with concrete fix instructions.",
    mutates_remote: false,
    possible_gates: [],
    args: [{ name: "code", description: "Error code (E_...) or numeric exit code.", required: true }],
    flags: []
  },
  {
    name: "login",
    summary: "Optional RFC 8628 device sign-in to okship.vyrakit.com for phone approvals and receipt logs.",
    mutates_remote: true,
    possible_gates: ["auth"],
    args: [],
    flags: [{ flag: "--cloud-url <url>", description: "Override okship cloud base URL (default: https://okship.vyrakit.com)." }]
  },
  {
    name: "db setup",
    summary: "Provision a Neon Postgres project via API and write DATABASE_URL into .env.local without printing the connection string.",
    mutates_remote: true,
    possible_gates: ["auth"],
    args: [],
    flags: [
      { flag: "--name <name>", description: "Neon project name (defaults to project slug)." },
      { flag: "--region <region>", description: "Optional Neon region_id (e.g. aws-us-east-1)." }
    ]
  },
  {
    name: "billing setup",
    summary: "Create a Stripe Product + Price + Webhook endpoint via API and write STRIPE_* keys into .env.local without leaking secrets.",
    mutates_remote: true,
    possible_gates: ["auth"],
    args: [],
    flags: [
      { flag: "--name <name>", description: 'Product name (defaults to "<Brand> Pro").' },
      { flag: "--price-usd <n>", description: "Price amount in USD (default: 19)." },
      { flag: "--interval <interval>", description: "month | year | one_time (default: month)." },
      { flag: "--domain <domain>", description: "Target production domain for webhook URL." }
    ]
  },
  {
    name: "billing simulate",
    summary: "Sign and POST a realistic HMAC-SHA256 webhook event (Stripe, Lemon Squeezy, Paddle, or Creem) to test your local or staging webhook route.",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: [
      { flag: "--event <type>", description: "checkout.session.completed | customer.subscription.deleted | invoice.paid | subscription_created | order_created" },
      { flag: "--url <url>", description: "Webhook URL (default: http://127.0.0.1:3000/api/webhooks/billing)." },
      { flag: "--email <email>", description: "Simulated customer email." },
      { flag: "--user-id <id>", description: "Optional user ID metadata." },
      { flag: "--provider <name>", description: "stripe | lemonsqueezy | paddle | creem (default: stripe)." }
    ]
  },
  {
    name: "billing",
    summary: "Return current plan, features, and limits (always free during beta).",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: "mcp",
    summary: "Run okship as a stdio Model Context Protocol (MCP) server.",
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  }
];
var FREE_ENTITLEMENT = {
  plan: "free",
  features: [
    "cli",
    "local_mcp",
    "local_gates",
    "remote_audit",
    "cloud_approvals_beta",
    "receipts_beta"
  ],
  limits: {
    daily_remote_audits: 20,
    cloud_devices: 5,
    receipt_retention_days: 30
  }
};

// packages/protocol/dist/helpers.js
import crypto from "crypto";
var CLI_VERSION = "0.4.1";
function makeId(prefix) {
  const bytes = crypto.randomBytes(8).toString("hex");
  return `${prefix}_${bytes}`;
}
function makeRunId() {
  return makeId("run");
}
function makeGateId() {
  return makeId("gate");
}
function buildErrorPayload(code, message, opts) {
  const def = getErrorDef(code);
  if (def) {
    return {
      payload: {
        code: def.code,
        title: def.title,
        message: message ?? def.title,
        fix: opts?.fix ?? def.fix,
        retryable: def.retryable,
        retry_after_s: opts?.retry_after_s,
        provider_message: opts?.provider_message,
        docs_url: def.docs_url
      },
      exitCode: def.exit_code
    };
  }
  return {
    payload: {
      code,
      title: "Unexpected error",
      message: message ?? code,
      fix: opts?.fix ?? "Run okship explain E_INTERNAL_ERROR for guidance.",
      retryable: false,
      retry_after_s: opts?.retry_after_s,
      provider_message: opts?.provider_message,
      docs_url: "https://okship.vyrakit.com/errors/E_INTERNAL_ERROR"
    },
    exitCode: EXIT_CODES.INTERNAL
  };
}
function gateTypeToExitCode(type) {
  switch (type) {
    case "auth":
      return EXIT_CODES.NEEDS_HUMAN_AUTH;
    case "payment":
      return EXIT_CODES.NEEDS_HUMAN_PAYMENT;
    case "confirm":
      return EXIT_CODES.NEEDS_HUMAN_CONFIRM;
    case "input":
      return EXIT_CODES.NEEDS_HUMAN_INPUT;
  }
}
function okEnvelope(data, opts) {
  return {
    envelope: {
      okship: PROTOCOL_VERSION,
      status: "ok",
      command: opts.command,
      run_id: opts.runId,
      data,
      gate: null,
      next: opts.next ?? [],
      warnings: opts.warnings ?? [],
      error: null,
      meta: {
        duration_ms: Math.max(0, Date.now() - opts.startedAt),
        cli_version: opts.cliVersion ?? CLI_VERSION,
        dry_run: Boolean(opts.dryRun)
      }
    },
    exitCode: EXIT_CODES.OK
  };
}
function needsHumanEnvelope(gate, opts, data) {
  return {
    envelope: {
      okship: PROTOCOL_VERSION,
      status: "needs_human",
      command: opts.command,
      run_id: opts.runId,
      data: data ?? null,
      gate,
      next: opts.next ?? [
        {
          cmd: gate.wait_cmd,
          why: "Run ONLY AFTER showing gate.url to the user and waiting for them to open/complete it. Do not block in the same turn.",
          auto: false
        },
        {
          cmd: gate.resume_cmd,
          why: "Run after the approval gate succeeds to resume the paused command.",
          auto: false
        }
      ],
      warnings: opts.warnings ?? [],
      error: null,
      meta: {
        duration_ms: Math.max(0, Date.now() - opts.startedAt),
        cli_version: opts.cliVersion ?? CLI_VERSION,
        dry_run: Boolean(opts.dryRun)
      }
    },
    exitCode: gateTypeToExitCode(gate.type)
  };
}
function failedEnvelope(code, message, opts) {
  const { payload, exitCode } = buildErrorPayload(code, message, {
    fix: opts.fix,
    retry_after_s: opts.retry_after_s,
    provider_message: opts.provider_message
  });
  return {
    envelope: {
      okship: PROTOCOL_VERSION,
      status: "failed",
      command: opts.command,
      run_id: opts.runId,
      data: opts.data ?? null,
      gate: null,
      next: opts.next ?? [
        { cmd: `okship explain ${payload.code} --json`, why: "Inspect error details and fix guidance.", auto: true }
      ],
      warnings: opts.warnings ?? [],
      error: payload,
      meta: {
        duration_ms: Math.max(0, Date.now() - opts.startedAt),
        cli_version: opts.cliVersion ?? CLI_VERSION,
        dry_run: Boolean(opts.dryRun)
      }
    },
    exitCode
  };
}

// packages/protocol/dist/openapi.js
import { z as z2 } from "zod";
function toJsonSchemaSafe(schema) {
  return z2.toJSONSchema(schema, {
    target: "draft-2020-12",
    unrepresentable: "any"
  });
}
function buildAllJsonSchemas() {
  return {
    envelope: toJsonSchemaSafe(EnvelopeSchema),
    gate: toJsonSchemaSafe(GateSchema),
    mandate: toJsonSchemaSafe(MandateSchema),
    entitlement: toJsonSchemaSafe(EntitlementSchema),
    state: toJsonSchemaSafe(ProjectStateSchema),
    audit: toJsonSchemaSafe(AuditResultSchema)
  };
}

// packages/core/dist/secrets.js
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
var ENV_MAP = {
  github: "OKSHIP_TOKEN_GITHUB",
  vercel: "OKSHIP_TOKEN_VERCEL",
  cloudflare: "OKSHIP_TOKEN_CLOUDFLARE",
  stripe: "OKSHIP_TOKEN_STRIPE",
  neon: "OKSHIP_TOKEN_NEON",
  okship_cloud: "OKSHIP_CLOUD_TOKEN",
  okship_cloud_url: "OKSHIP_CLOUD_URL"
};
var SERVICE_NAME = "io.github.okship-hq.cli";
function readJsonFile(filePath) {
  try {
    if (!fs.existsSync(filePath))
      return {};
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return {};
  }
}
function writeJsonFileSecure(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 448 });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 384 });
  fs.renameSync(tmp, filePath);
  try {
    fs.chmodSync(filePath, 384);
  } catch {
  }
}
function hasCommand(cmd) {
  try {
    execFileSync("which", [cmd], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
function createSecretStore(opts) {
  const overrideFile = opts?.filePath ?? process.env.OKSHIP_SECRET_FILE;
  if (overrideFile) {
    return {
      get: (k) => process.env[ENV_MAP[k]] || readJsonFile(overrideFile)[k],
      set: (k, v) => {
        const cur = readJsonFile(overrideFile);
        cur[k] = v;
        writeJsonFileSecure(overrideFile, cur);
      },
      delete: (k) => {
        const cur = readJsonFile(overrideFile);
        delete cur[k];
        writeJsonFileSecure(overrideFile, cur);
      },
      has: (k) => Boolean(process.env[ENV_MAP[k]] || readJsonFile(overrideFile)[k]),
      backend: () => "file-0600"
    };
  }
  const platform = os.platform();
  if (platform === "darwin" && hasCommand("security")) {
    return {
      get: (k) => {
        const fromEnv = process.env[ENV_MAP[k]];
        if (fromEnv)
          return fromEnv;
        try {
          const out = execFileSync("security", ["find-generic-password", "-s", SERVICE_NAME, "-a", k, "-w"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
          return out || void 0;
        } catch {
          return void 0;
        }
      },
      set: (k, v) => {
        execFileSync("security", ["add-generic-password", "-U", "-s", SERVICE_NAME, "-a", k, "-w", v], { stdio: "ignore" });
      },
      delete: (k) => {
        try {
          execFileSync("security", ["delete-generic-password", "-s", SERVICE_NAME, "-a", k], { stdio: "ignore" });
        } catch {
        }
      },
      has: (k) => {
        if (process.env[ENV_MAP[k]])
          return true;
        try {
          execFileSync("security", ["find-generic-password", "-s", SERVICE_NAME, "-a", k], { stdio: "ignore" });
          return true;
        } catch {
          return false;
        }
      },
      backend: () => "macos-keychain"
    };
  }
  if (platform === "linux" && hasCommand("secret-tool")) {
    return {
      get: (k) => {
        const fromEnv = process.env[ENV_MAP[k]];
        if (fromEnv)
          return fromEnv;
        try {
          const out = execFileSync("secret-tool", ["lookup", "service", SERVICE_NAME, "account", k], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
          return out || void 0;
        } catch {
          return void 0;
        }
      },
      set: (k, v) => {
        execFileSync("secret-tool", ["store", `--label=okship:${k}`, "service", SERVICE_NAME, "account", k], { input: v, stdio: ["pipe", "ignore", "ignore"] });
      },
      delete: (k) => {
        try {
          execFileSync("secret-tool", ["clear", "service", SERVICE_NAME, "account", k], { stdio: "ignore" });
        } catch {
        }
      },
      has: (k) => {
        if (process.env[ENV_MAP[k]])
          return true;
        try {
          const out = execFileSync("secret-tool", ["lookup", "service", SERVICE_NAME, "account", k], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
          return out.length > 0;
        } catch {
          return false;
        }
      },
      backend: () => "linux-libsecret"
    };
  }
  const fallbackPath = path.join(os.homedir(), ".okship", "credentials.json");
  return {
    get: (k) => process.env[ENV_MAP[k]] || readJsonFile(fallbackPath)[k],
    set: (k, v) => {
      const cur = readJsonFile(fallbackPath);
      cur[k] = v;
      writeJsonFileSecure(fallbackPath, cur);
    },
    delete: (k) => {
      const cur = readJsonFile(fallbackPath);
      delete cur[k];
      writeJsonFileSecure(fallbackPath, cur);
    },
    has: (k) => Boolean(process.env[ENV_MAP[k]] || readJsonFile(fallbackPath)[k]),
    backend: () => "file-0600"
  };
}

// packages/core/dist/state.js
import fs2 from "fs";
import path2 from "path";
var STATE_DIR = ".okship";
var STATE_FILE = "state.json";
var LOCAL_GATES_DIR = "local-gates";
function getStatePath(cwd) {
  return path2.join(cwd, STATE_DIR, STATE_FILE);
}
function getLocalGatesDir(cwd) {
  return path2.join(cwd, STATE_DIR, LOCAL_GATES_DIR);
}
function readState(cwd) {
  const filePath = getStatePath(cwd);
  if (!fs2.existsSync(filePath))
    return null;
  const raw = JSON.parse(fs2.readFileSync(filePath, "utf8"));
  return ProjectStateSchema.parse(raw);
}
function writeState(cwd, state) {
  const dir = path2.join(cwd, STATE_DIR);
  fs2.mkdirSync(dir, { recursive: true });
  const next = {
    ...state,
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  const filePath = getStatePath(cwd);
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs2.writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", "utf8");
  fs2.renameSync(tmp, filePath);
}
function createInitialState(opts) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    okship: PROTOCOL_VERSION,
    project: opts.project,
    brand: opts.brand ?? opts.project,
    template: opts.template ?? "next-saas",
    created_at: now,
    updated_at: now,
    steps: {
      init: "done",
      "connect.github": "pending",
      "connect.vercel": "pending",
      deploy: "pending",
      domain: "pending",
      audit: "pending",
      launch: "pending"
    },
    resources: {
      github_repo: null,
      vercel_project_id: null,
      vercel_url: null,
      domain: opts.domain ?? null,
      indexnow_key: opts.indexnowKey ?? null
    },
    gates: [],
    last_run_id: null,
    pending_resume: null
  };
}
function upsertGateRef(state, gateRef) {
  const idx = state.gates.findIndex((g2) => g2.id === gateRef.id);
  const gates = [...state.gates];
  if (idx >= 0) {
    gates[idx] = gateRef;
  } else {
    gates.unshift(gateRef);
  }
  return { ...state, gates: gates.slice(0, 50) };
}
function ensureGitignoreEntry(cwd, entry) {
  const gitignorePath = path2.join(cwd, ".gitignore");
  const existing = fs2.existsSync(gitignorePath) ? fs2.readFileSync(gitignorePath, "utf8") : "";
  const lines = existing.split(/\r?\n/);
  if (!lines.some((l) => l.trim() === entry)) {
    const prefix = existing.length && !existing.endsWith("\n") ? "\n" : "";
    fs2.writeFileSync(gitignorePath, `${existing}${prefix}${entry}
`, "utf8");
  }
}
function saveLatestAudit(cwd, audit) {
  const dir = path2.join(cwd, STATE_DIR);
  fs2.mkdirSync(dir, { recursive: true });
  const filePath = path2.join(dir, "latest-audit.json");
  fs2.writeFileSync(filePath, JSON.stringify(audit, null, 2) + "\n", "utf8");
  return filePath;
}
function readLatestAudit(cwd) {
  const filePath = path2.join(cwd, STATE_DIR, "latest-audit.json");
  if (!fs2.existsSync(filePath))
    return null;
  try {
    return JSON.parse(fs2.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

// packages/core/dist/validation.js
import dns from "dns/promises";
import net from "net";
var SLUG_RE = /^[a-z0-9][a-z0-9-]{0,46}[a-z0-9]$/;
var DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
function isValidSlug(slug) {
  return SLUG_RE.test(slug);
}
function isValidDomain(domain) {
  return DOMAIN_RE.test(domain.trim());
}
function isValidHttpUrl(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
function ipv4ToInt(ip) {
  const parts = ip.split(".").map(Number);
  return ((parts[0] ?? 0) << 24 | (parts[1] ?? 0) << 16 | (parts[2] ?? 0) << 8 | (parts[3] ?? 0)) >>> 0;
}
function inCidrV4(ip, base, prefix) {
  const mask = prefix === 0 ? 0 : ~0 << 32 - prefix >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}
function isPrivateOrReservedIp(ip) {
  const normalized = ip.toLowerCase().trim();
  if (normalized.startsWith("::ffff:")) {
    const v4 = normalized.slice("::ffff:".length);
    if (net.isIPv4(v4))
      return isPrivateOrReservedIp(v4);
  }
  if (net.isIPv4(normalized)) {
    return inCidrV4(normalized, "0.0.0.0", 8) || inCidrV4(normalized, "10.0.0.0", 8) || inCidrV4(normalized, "100.64.0.0", 10) || inCidrV4(normalized, "127.0.0.0", 8) || inCidrV4(normalized, "169.254.0.0", 16) || inCidrV4(normalized, "172.16.0.0", 12) || inCidrV4(normalized, "192.0.0.0", 24) || inCidrV4(normalized, "192.0.2.0", 24) || inCidrV4(normalized, "192.168.0.0", 16) || inCidrV4(normalized, "198.18.0.0", 15) || inCidrV4(normalized, "198.51.100.0", 24) || inCidrV4(normalized, "203.0.113.0", 24) || inCidrV4(normalized, "224.0.0.0", 4) || inCidrV4(normalized, "240.0.0.0", 4);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === "::" || normalized === "::1")
      return true;
    const first = normalized.split(":")[0] ?? "";
    if (first.startsWith("fc") || first.startsWith("fd"))
      return true;
    if (/^fe[89ab]/.test(first))
      return true;
    if (first.startsWith("ff"))
      return true;
    return false;
  }
  return true;
}
var DnsLookupError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "DnsLookupError";
  }
};
async function assertPublicUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new Error(`Invalid URL: ${raw}`);
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error(`Unsupported protocol: ${u.protocol}`);
  }
  const hostname = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal") || hostname === "metadata.google.internal") {
    throw new Error(`Blocked internal hostname: ${hostname}`);
  }
  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error(`Blocked private or reserved IP: ${hostname}`);
    }
    return u;
  }
  let addresses;
  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch (err) {
    throw new DnsLookupError(`DNS lookup failed for ${hostname}: ${err.message}`);
  }
  if (!addresses.length) {
    throw new DnsLookupError(`DNS returned no records for ${hostname}`);
  }
  for (const addr of addresses) {
    if (isPrivateOrReservedIp(addr.address)) {
      throw new Error(`Hostname ${hostname} resolved to blocked IP ${addr.address}`);
    }
  }
  return u;
}

// packages/core/dist/audit.js
var AI_BOTS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot"];
function gradeFromScore(score) {
  if (score >= 90)
    return "A";
  if (score >= 80)
    return "B";
  if (score >= 65)
    return "C";
  if (score >= 50)
    return "D";
  return "F";
}
function extractMeta(html, attr, key) {
  const re1 = new RegExp(`<meta[^>]*${attr}=["']${key}["'][^>]*content=["']([^"']*)["'][^>]*>`, "i");
  const re2 = new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*${attr}=["']${key}["'][^>]*>`, "i");
  return re1.exec(html)?.[1]?.trim() || re2.exec(html)?.[1]?.trim() || null;
}
function extractTag(html, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const raw = re.exec(html)?.[1];
  if (!raw)
    return null;
  return raw.replace(/<[^>]+>/g, "").trim() || null;
}
function parseBlockedAiBots(robotsTxt) {
  const lines = robotsTxt.split(/\r?\n/);
  const blocks = [];
  let current = null;
  for (const rawLine of lines) {
    const line = rawLine.split("#")[0]?.trim() ?? "";
    if (!line)
      continue;
    const colon = line.indexOf(":");
    if (colon === -1)
      continue;
    const field = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (field === "user-agent") {
      if (!current || current.rules.length > 0) {
        current = { agents: [], rules: [] };
        blocks.push(current);
      }
      current.agents.push(val.toLowerCase());
    } else if (current && (field === "disallow" || field === "allow")) {
      current.rules.push({ type: field, path: val });
    }
  }
  const blocked = [];
  for (const bot of AI_BOTS) {
    const botLower = bot.toLowerCase();
    const specific = blocks.filter((b) => b.agents.includes(botLower));
    const applicable = specific.length > 0 ? specific : blocks.filter((b) => b.agents.includes("*"));
    const disallowsRoot = applicable.some((b) => b.rules.some((r) => r.type === "disallow" && r.path === "/"));
    const allowsRoot = applicable.some((b) => b.rules.some((r) => r.type === "allow" && r.path === "/"));
    if (disallowsRoot && !allowsRoot)
      blocked.push(bot);
  }
  return blocked;
}
async function safeFetch(url, opts) {
  if (!opts.allowPrivateNetwork) {
    await assertPublicUrl(url);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  const start = Date.now();
  try {
    const res = await opts.fetchImpl(url, {
      method: opts.method ?? "GET",
      redirect: opts.redirect ?? "follow",
      headers: {
        "user-agent": "okship-audit/0.1 (+https://okship.vyrakit.com)",
        ...opts.headers
      },
      signal: controller.signal
    });
    const ttfbMs = Date.now() - start;
    if (!opts.allowPrivateNetwork && res.url && res.url !== url) {
      await assertPublicUrl(res.url);
    }
    return { res, ttfbMs };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
var SsrfBlockedError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "SsrfBlockedError";
  }
};
async function runAudit(rawUrl, opts) {
  const startedAt = Date.now();
  const timeoutMs = opts?.timeoutMs ?? 1e4;
  const allowPrivateNetwork = Boolean(opts?.allowPrivateNetwork);
  const fetchImpl = opts?.fetchImpl ?? fetch;
  if (!isValidHttpUrl(rawUrl)) {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }
  if (!allowPrivateNetwork) {
    try {
      await assertPublicUrl(rawUrl);
    } catch (err) {
      if (err instanceof DnsLookupError) {
        throw err;
      }
      throw new SsrfBlockedError(err.message);
    }
  }
  const baseUrl = new URL(rawUrl);
  const origin = baseUrl.origin;
  const mainFetch = await safeFetch(rawUrl, {
    timeoutMs,
    fetchImpl,
    allowPrivateNetwork
  });
  if (!mainFetch) {
    const hasProxyEnv = Boolean(process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy);
    const nodeMajor = Number(process.versions.node.split(".")[0] ?? 0);
    const proxyHint = hasProxyEnv && nodeMajor < 22 ? " (Note: Node <22 native fetch ignores HTTPS_PROXY; use Node 22+ with NODE_USE_ENV_PROXY=1 or check direct network connectivity.)" : "";
    throw new Error(`Failed to fetch ${rawUrl}${proxyHint}`);
  }
  const { res: mainRes, ttfbMs } = mainFetch;
  const finalUrl = mainRes.url || rawUrl;
  const finalOrigin = new URL(finalUrl).origin;
  const html = await mainRes.text();
  const htmlBytes = Buffer.byteLength(html, "utf8");
  const [robotsFetch, sitemapFetch, llmsFetch, mdFetch, privacyFetch, privacyAltFetch, termsFetch, tosFetch, refundFetch, refundAltFetch] = await Promise.all([
    safeFetch(`${finalOrigin}/robots.txt`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(`${finalOrigin}/sitemap.xml`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(`${finalOrigin}/llms.txt`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(finalUrl, {
      timeoutMs,
      fetchImpl,
      allowPrivateNetwork,
      headers: { accept: "text/markdown" }
    }),
    safeFetch(`${finalOrigin}/privacy`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(`${finalOrigin}/privacy-policy`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(`${finalOrigin}/terms`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(`${finalOrigin}/tos`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(`${finalOrigin}/refund`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
    safeFetch(`${finalOrigin}/refund-policy`, { timeoutMs, fetchImpl, allowPrivateNetwork })
  ]);
  const robotsTxt = robotsFetch && robotsFetch.res.ok ? await robotsFetch.res.text() : "";
  const sitemapText = sitemapFetch && sitemapFetch.res.ok ? await sitemapFetch.res.text() : "";
  const llmsTxt = llmsFetch && llmsFetch.res.ok ? await llmsFetch.res.text() : "";
  const checks = [];
  const add = (id, category, title2, weight, pass, evidence, fix, autofix_available = false, partial) => {
    const earned = pass ? weight : Math.max(0, Math.min(weight, partial ?? 0));
    checks.push({ id, category, title: title2, weight, earned, pass, evidence, fix, autofix_available });
  };
  const isHttps = finalUrl.startsWith("https://");
  add("sec.https", "security", "HTTPS enabled", 8, isHttps, isHttps ? `Final URL uses HTTPS (${finalUrl})` : `Final URL is not HTTPS (${finalUrl})`, "Serve the site over HTTPS and redirect HTTP requests to HTTPS.");
  add("sec.status", "security", "HTTP 200 reachable", 4, mainRes.status >= 200 && mainRes.status < 300, `HTTP ${mainRes.status}`, "Ensure the landing route returns HTTP 200 without errors.");
  const hsts = mainRes.headers.get("strict-transport-security");
  add("sec.hsts", "security", "HSTS header present", 4, Boolean(hsts), hsts ? `strict-transport-security: ${hsts}` : "Missing strict-transport-security header", "Add Strict-Transport-Security: max-age=31536000; includeSubDomains.");
  const xcto = mainRes.headers.get("x-content-type-options");
  const csp = mainRes.headers.get("content-security-policy");
  const xfo = mainRes.headers.get("x-frame-options");
  const secHeaderCount = [xcto, csp, xfo].filter(Boolean).length;
  add("sec.headers", "security", "Security headers configured", 4, secHeaderCount >= 2, `Found ${secHeaderCount}/3 (x-content-type-options, content-security-policy, x-frame-options)`, "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header.", false, secHeaderCount === 1 ? 2 : 0);
  const title = extractTag(html, "title");
  add("seo.title", "seo", "Title tag present", 4, Boolean(title && title.length >= 10), title ? `Title (${title.length} chars): ${title.slice(0, 80)}` : "Missing <title>", "Add a descriptive <title> between 10 and 65 characters.");
  const desc = extractMeta(html, "name", "description");
  add("seo.description", "seo", "Meta description present", 4, Boolean(desc && desc.length >= 40), desc ? `Description (${desc.length} chars)` : "Missing meta description", 'Add a concise <meta name="description" content="..."> summarizing the product value.');
  const hasCanonical = /<link[^>]*rel=["']canonical["'][^>]*>/i.test(html);
  add("seo.canonical", "seo", "Canonical URL set", 3, hasCanonical, hasCanonical ? 'rel="canonical" found' : "Missing canonical link tag", 'Add <link rel="canonical" href="https://yourdomain.com/"> in <head>.');
  const h1 = extractTag(html, "h1");
  add("seo.h1", "seo", "Primary H1 heading present", 3, Boolean(h1), h1 ? `H1: ${h1.slice(0, 80)}` : "Missing <h1>", "Include one clear <h1> describing the product on the homepage.");
  add("seo.robots", "seo", "robots.txt reachable", 3, Boolean(robotsFetch?.res.ok && robotsTxt.length > 0), robotsFetch?.res.ok ? `HTTP ${robotsFetch.res.status} (${robotsTxt.length} bytes)` : "robots.txt missing or unreachable", "Serve /robots.txt allowing crawlers and referencing your sitemap.", true);
  const validSitemap = Boolean(sitemapFetch?.res.ok && /<urlset|<sitemapindex/i.test(sitemapText));
  add("seo.sitemap", "seo", "sitemap.xml reachable", 3, validSitemap, validSitemap ? `Valid XML sitemap (${sitemapText.length} bytes)` : "sitemap.xml missing or invalid XML", "Serve a valid /sitemap.xml listing all public routes.", true);
  const hasLlms = Boolean(llmsFetch?.res.ok && llmsTxt.trim().startsWith("#"));
  add("ai.llms_txt", "ai_discovery", "llms.txt published", 8, hasLlms, hasLlms ? `llms.txt found (${llmsTxt.length} bytes)` : "Missing or malformed /llms.txt", 'Publish /llms.txt starting with "# Brand" followed by a blockquote summary and H2 link sections.', true);
  const blockedBots = robotsTxt ? parseBlockedAiBots(robotsTxt) : [];
  add("ai.crawlers", "ai_discovery", "AI search crawlers allowed", 7, Boolean(robotsFetch?.res.ok && blockedBots.length === 0), !robotsFetch?.res.ok ? "robots.txt unavailable" : blockedBots.length === 0 ? `All ${AI_BOTS.length} AI crawlers allowed` : `Blocked: ${blockedBots.join(", ")}`, "Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt.", true);
  const hasJsonLd = /<script[^>]*type=["']application\/ld\+json["'][^>]*>/i.test(html);
  add("ai.json_ld", "ai_discovery", "Structured JSON-LD present", 5, hasJsonLd, hasJsonLd ? "application/ld+json script tag found" : "No JSON-LD structured data found", "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>.", true);
  const mdContentType = mdFetch?.res.headers.get("content-type") ?? "";
  const hasMdNegotiation = Boolean(mdFetch?.res.ok && mdContentType.toLowerCase().includes("text/markdown"));
  add("ai.markdown_negotiation", "ai_discovery", "Markdown content negotiation", 5, hasMdNegotiation, hasMdNegotiation ? `Accept: text/markdown returned ${mdContentType}` : `Accept: text/markdown returned ${mdContentType || "no response"}`, "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs.");
  const ogTitle = extractMeta(html, "property", "og:title");
  const ogDesc = extractMeta(html, "property", "og:description");
  const ogImage = extractMeta(html, "property", "og:image");
  const twCard = extractMeta(html, "name", "twitter:card");
  add("social.og_tags", "social", "Open Graph meta tags complete", 5, Boolean(ogTitle && ogDesc && ogImage), `og:title=${Boolean(ogTitle)}, og:description=${Boolean(ogDesc)}, og:image=${Boolean(ogImage)}`, "Add og:title, og:description, and og:image (1200x630) meta tags.", false, ogTitle || ogImage ? 2 : 0);
  add("social.twitter_card", "social", "Twitter card configured", 5, Boolean(twCard), twCard ? `twitter:card=${twCard}` : "Missing twitter:card meta tag", 'Add <meta name="twitter:card" content="summary_large_image">.');
  const hasPrivacyLink = /href=["'][^"']*privacy[^"']*["']/i.test(html);
  const hasTermsLink = /href=["'][^"']*terms[^"']*["']/i.test(html);
  const hasRefundLink = /href=["'][^"']*refund[^"']*["']/i.test(html);
  const privacyOk = Boolean(privacyFetch?.res.ok) || hasPrivacyLink;
  const termsOk = Boolean(termsFetch?.res.ok) || hasTermsLink;
  const refundOk = Boolean(refundFetch?.res.ok) || hasRefundLink;
  const hasContact = /mailto:/i.test(html) || /href=["'][^"']*contact[^"']*["']/i.test(html) || /support@|hello@|team@/i.test(html);
  const privacyPage = privacyFetch?.res.ok ? "/privacy" : privacyAltFetch?.res.ok ? "/privacy-policy" : null;
  const termsPage = termsFetch?.res.ok ? "/terms" : tosFetch?.res.ok ? "/tos" : null;
  const refundPage = refundFetch?.res.ok ? "/refund" : refundAltFetch?.res.ok ? "/refund-policy" : null;
  add("comp.privacy", "compliance", "Privacy policy accessible", 4, Boolean(privacyPage), privacyPage ? `${privacyPage} returned HTTP 200` : privacyOk ? "Link found but privacy page returned non-200" : "Missing /privacy or /privacy-policy page", "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval.", true);
  add("comp.terms", "compliance", "Terms of service accessible", 4, Boolean(termsPage), termsPage ? `${termsPage} returned HTTP 200` : termsOk ? "Link found but terms page returned non-200" : "Missing /terms or /tos page", "Publish an accessible /terms (or /tos) page covering acceptable use and liability.", true);
  add("comp.refund", "compliance", "Refund policy accessible", 4, Boolean(refundPage), refundPage ? `${refundPage} returned HTTP 200` : refundOk ? "Link found but refund page returned non-200" : "Missing /refund or /refund-policy page", "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers).", true);
  add("comp.contact", "compliance", "Contact email or page visible", 3, hasContact, hasContact ? "Contact signal detected in HTML" : "No mailto:, contact link, or support email detected", "Add a visible support email or /contact link in your footer.");
  add("perf.ttfb", "performance", "Fast initial TTFB", 5, ttfbMs <= 800, `TTFB: ${ttfbMs} ms`, "Cache static pages at the CDN edge to keep TTFB under 800ms.", false, ttfbMs <= 1500 ? 3 : 0);
  add("perf.html_size", "performance", "Lean HTML payload", 3, htmlBytes <= 15e4, `HTML size: ${(htmlBytes / 1024).toFixed(1)} KB`, "Keep initial HTML under 150 KB by deferring large inline payloads.", false, htmlBytes <= 3e5 ? 1 : 0);
  const headMatch = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? "";
  const blockingScripts = (headMatch.match(/<script(?![^>]*(?:\bdefer\b|\basync\b|\bnomodule\b|type=["'](?:application\/ld\+json|module)["']))[^>]*\bsrc=/gi) ?? []).length;
  add("perf.blocking_scripts", "performance", "No render-blocking head scripts", 2, blockingScripts === 0, `${blockingScripts} blocking <script src> tag(s) in <head>`, "Add defer/async or move scripts to the bottom of the document.");
  const categories = [
    "security",
    "seo",
    "ai_discovery",
    "social",
    "compliance",
    "performance"
  ];
  const categoryScores = {};
  let totalEarned = 0;
  let totalPossible = 0;
  for (const cat of categories) {
    const catChecks = checks.filter((c) => c.category === cat);
    const earned = catChecks.reduce((s, c) => s + c.earned, 0);
    const possible = catChecks.reduce((s, c) => s + c.weight, 0);
    categoryScores[cat] = { earned, possible };
    totalEarned += earned;
    totalPossible += possible;
  }
  const score = totalPossible > 0 ? Math.round(totalEarned / totalPossible * 100) : 0;
  const failed = checks.filter((c) => !c.pass);
  const summary = failed.length === 0 ? `All ${checks.length} checks passed (${score}/100, Grade ${gradeFromScore(score)}).` : `${checks.length - failed.length}/${checks.length} checks passed (${score}/100, Grade ${gradeFromScore(score)}). Top fix: ${failed[0]?.title}.`;
  void origin;
  return {
    url: rawUrl,
    final_url: finalUrl,
    checked_at: (/* @__PURE__ */ new Date()).toISOString(),
    score,
    grade: gradeFromScore(score),
    category_scores: categoryScores,
    checks,
    summary,
    duration_ms: Math.max(0, Date.now() - startedAt)
  };
}

// packages/core/dist/local-gate.js
import { spawn } from "child_process";
import crypto2 from "crypto";
import fs3 from "fs";
import http from "http";
import path3 from "path";
import { fileURLToPath } from "url";
function readLocalGateRecord(cwd, gateId) {
  const filePath = path3.join(getLocalGatesDir(cwd), `${gateId}.json`);
  if (!fs3.existsSync(filePath))
    return null;
  try {
    return JSON.parse(fs3.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}
async function spawnDetachedLocalGate(opts) {
  const id = makeGateId();
  const capability = crypto2.randomBytes(16).toString("hex");
  const csrf = crypto2.randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + (opts.ttlSeconds ?? 600) * 1e3).toISOString();
  const spec = {
    id,
    type: opts.type,
    provider: opts.provider,
    title: opts.title,
    reason: opts.reason,
    risk: opts.risk,
    capability,
    csrf,
    expires_at: expiresAt,
    secret_key: opts.secretKey,
    input_label: opts.inputLabel,
    action: opts.action,
    metadata: opts.metadata
  };
  const gatesDir = getLocalGatesDir(opts.cwd);
  fs3.mkdirSync(gatesDir, { recursive: true, mode: 448 });
  const specPath = path3.join(gatesDir, `${id}.spec.json`);
  fs3.writeFileSync(specPath, JSON.stringify(spec, null, 2), { mode: 384 });
  const __dirname = path3.dirname(fileURLToPath(import.meta.url));
  const daemonScript = path3.join(__dirname, "gate-daemon.js");
  if (!fs3.existsSync(daemonScript)) {
    throw new Error(`Gate daemon script missing at ${daemonScript}. Run npm run build first.`);
  }
  const child = spawn(process.execPath, [daemonScript, opts.cwd, specPath], {
    detached: true,
    stdio: "ignore"
  });
  child.unref();
  const recordPath = path3.join(gatesDir, `${id}.json`);
  let rec = null;
  for (let i = 0; i < 60; i++) {
    if (fs3.existsSync(recordPath)) {
      rec = readLocalGateRecord(opts.cwd, id);
      if (rec?.url)
        break;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  if (!rec) {
    throw new Error("Local gate daemon failed to start in time.");
  }
  if (opts.openBrowser) {
    const opener = process.platform === "darwin" ? "open" : process.platform === "win32" ? "start" : "xdg-open";
    try {
      const b = spawn(opener, [rec.url], { detached: true, stdio: "ignore" });
      b.on("error", () => {
      });
      b.unref();
    } catch {
    }
  }
  return {
    id,
    type: opts.type,
    provider: opts.provider,
    title: opts.title,
    reason: opts.reason,
    risk: opts.risk,
    status: "pending",
    url: rec.url,
    expires_at: expiresAt,
    wait_cmd: `okship wait ${id} --json`,
    resume_cmd: "okship resume --json",
    agent_instruction: opts.type === "auth" ? "STOP and show gate.url to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd \u2014 do NOT block on wait in the same turn. Never ask the user to paste tokens or secrets into chat." : "STOP and show gate.url and reason to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd \u2014 do NOT block on wait in the same turn.",
    metadata: opts.metadata
  };
}

// packages/core/dist/providers.js
import { execFileSync as execFileSync2 } from "child_process";
import fs4 from "fs";
import path4 from "path";
var ProviderError = class extends Error {
  status;
  retryable;
  constructor(status, message) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.retryable = status === 429 || status >= 500;
  }
};
async function fetchJson(url, init, fetchImpl) {
  const res = await fetchImpl(url, init);
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { message: text.slice(0, 300) };
  }
  if (!res.ok) {
    const errObj = parsed;
    const msg = errObj?.error?.message ?? errObj?.message ?? `HTTP ${res.status} from ${url}`;
    throw new ProviderError(res.status, msg);
  }
  return parsed;
}
function createGitHubAdapter(token, fetchImpl = fetch) {
  const base = "https://api.github.com";
  const headers = {
    authorization: `Bearer ${token}`,
    accept: "application/vnd.github+json",
    "user-agent": "okship-cli/0.1"
  };
  return {
    async whoami() {
      return fetchJson(`${base}/user`, { headers }, fetchImpl);
    },
    async ensureRepo(name, isPrivate = true) {
      const me = await this.whoami();
      const fullName = `${me.login}/${name}`;
      const existing = await fetchImpl(`${base}/repos/${fullName}`, { headers });
      if (existing.ok) {
        const data = await existing.json();
        return { ...data, created: false };
      }
      const created = await fetchJson(`${base}/user/repos`, {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({
          name,
          private: isPrivate,
          auto_init: false,
          description: `Scaffolded with okship`
        })
      }, fetchImpl);
      return { ...created, created: true };
    }
  };
}
function collectUploadFiles(rootDir) {
  const skipDirs = /* @__PURE__ */ new Set(["node_modules", ".next", ".git", ".okship", "dist", ".turbo"]);
  const files = [];
  const walk = (dir) => {
    for (const entry of fs4.readdirSync(dir, { withFileTypes: true })) {
      if (skipDirs.has(entry.name))
        continue;
      const full = path4.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const rel = path4.relative(rootDir, full).replaceAll("\\", "/");
        const buf = fs4.readFileSync(full);
        if (buf.length > 5e6)
          continue;
        files.push({ file: rel, data: buf.toString("utf8") });
      }
    }
  };
  walk(rootDir);
  return files;
}
function createVercelAdapter(token, fetchImpl = fetch) {
  const base = "https://api.vercel.com";
  const headers = {
    authorization: `Bearer ${token}`,
    "content-type": "application/json"
  };
  return {
    async whoami() {
      return fetchJson(`${base}/v2/user`, { headers }, fetchImpl);
    },
    async ensureProject(name) {
      const check = await fetchImpl(`${base}/v9/projects/${encodeURIComponent(name)}`, { headers });
      if (check.ok) {
        const data = await check.json();
        return { ...data, created: false };
      }
      const created = await fetchJson(`${base}/v10/projects`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name, framework: "nextjs" })
      }, fetchImpl);
      return { ...created, created: true };
    },
    async createDeployment(opts) {
      const files = collectUploadFiles(opts.cwd);
      const data = await fetchJson(`${base}/v13/deployments`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: opts.projectName,
          target: opts.target === "production" ? "production" : void 0,
          files: files.map((f) => ({ file: f.file, data: f.data, encoding: "utf-8" })),
          projectSettings: { framework: "nextjs" }
        })
      }, fetchImpl);
      const url = data.url.startsWith("http") ? data.url : `https://${data.url}`;
      return { id: data.id, url, readyState: data.readyState ?? "QUEUED" };
    },
    async attachDomain(projectIdOrName, domain) {
      return fetchJson(`${base}/v10/projects/${encodeURIComponent(projectIdOrName)}/domains`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: domain })
      }, fetchImpl);
    },
    async getDomainConfig(domain) {
      return fetchJson(`${base}/v6/domains/${encodeURIComponent(domain)}/config`, { headers }, fetchImpl);
    },
    async syncEnvVars(projectIdOrName, vars, targets = ["production", "preview"]) {
      const synced = [];
      for (const [key, value] of Object.entries(vars)) {
        if (!key || value === "")
          continue;
        await fetchJson(`${base}/v10/projects/${encodeURIComponent(projectIdOrName)}/env?upsert=true`, {
          method: "POST",
          headers,
          body: JSON.stringify({ key, value, type: "encrypted", target: targets })
        }, fetchImpl);
        synced.push(key);
      }
      return { synced };
    }
  };
}
function createCloudflareAdapter(token, fetchImpl = fetch) {
  const base = "https://api.cloudflare.com/client/v4";
  const headers = {
    authorization: `Bearer ${token}`,
    "content-type": "application/json"
  };
  return {
    async verify() {
      return fetchJson(`${base}/user/tokens/verify`, { headers }, fetchImpl);
    },
    async findZone(domain) {
      const parts = domain.split(".");
      for (let i = 0; i < parts.length - 1; i++) {
        const candidate = parts.slice(i).join(".");
        const res = await fetchJson(`${base}/zones?name=${encodeURIComponent(candidate)}`, { headers }, fetchImpl);
        if (res.result[0])
          return res.result[0];
      }
      return null;
    },
    async upsertDnsRecord(zoneId, record) {
      const existing = await fetchJson(`${base}/zones/${zoneId}/dns_records?type=${record.type}&name=${encodeURIComponent(record.name)}`, { headers }, fetchImpl);
      if (existing.result[0]) {
        const updated = await fetchJson(`${base}/zones/${zoneId}/dns_records/${existing.result[0].id}`, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            type: record.type,
            name: record.name,
            content: record.content,
            proxied: Boolean(record.proxied)
          })
        }, fetchImpl);
        return updated.result;
      }
      const created = await fetchJson(`${base}/zones/${zoneId}/dns_records`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          type: record.type,
          name: record.name,
          content: record.content,
          proxied: Boolean(record.proxied)
        })
      }, fetchImpl);
      return created.result;
    }
  };
}
function sanitizeSecret(text, secret) {
  if (!secret)
    return text;
  return text.split(secret).join("[REDACTED]");
}
function safeGitCommitAndPush(opts) {
  const exec = opts.execImpl ?? execFileSync2;
  const branch = opts.branch ?? "main";
  const remoteUrl = `https://github.com/${opts.repoFullName}.git`;
  const basicAuth = Buffer.from(`x-access-token:${opts.token}`).toString("base64");
  const runGit = (args, extraEnv) => exec("git", args, {
    cwd: opts.cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ...extraEnv }
  });
  try {
    if (!fs4.existsSync(path4.join(opts.cwd, ".git"))) {
      runGit(["init", "-b", branch]);
    }
    const giPath = path4.join(opts.cwd, ".gitignore");
    const existingGi = fs4.existsSync(giPath) ? fs4.readFileSync(giPath, "utf8") : "";
    const giLines = new Set(existingGi.split(/\r?\n/).map((l) => l.trim()));
    const requiredIgnores = [".okship/", ".env", ".env.local", "node_modules/", ".next/"];
    const missing = requiredIgnores.filter((r) => !giLines.has(r));
    if (missing.length > 0) {
      const prefix = existingGi.length && !existingGi.endsWith("\n") ? "\n" : "";
      fs4.writeFileSync(giPath, `${existingGi}${prefix}${missing.join("\n")}
`, "utf8");
    }
    runGit(["add", "-A"]);
    let committed = false;
    const status = String(runGit(["status", "--porcelain"])).trim();
    if (status.length > 0) {
      runGit([
        "-c",
        "user.name=okship-bot",
        "-c",
        "user.email=bot@okship.vyrakit.com",
        "commit",
        "-m",
        opts.commitMessage ?? "chore: deploy via okship"
      ]);
      committed = true;
    }
    try {
      runGit(["remote", "get-url", "origin"]);
      runGit(["remote", "set-url", "origin", remoteUrl]);
    } catch {
      runGit(["remote", "add", "origin", remoteUrl]);
    }
    runGit(["-c", `http.https://github.com/.extraHeader=Authorization: Basic ${basicAuth}`, "push", "-u", "origin", `HEAD:${branch}`], { GIT_TERMINAL_PROMPT: "0" });
    return { pushed: true, committed, remoteUrl };
  } catch (err) {
    const raw = err.stderr || err.message || "git push failed";
    return {
      pushed: false,
      committed: false,
      remoteUrl,
      error: sanitizeSecret(sanitizeSecret(String(raw).trim().slice(0, 300), basicAuth), opts.token)
    };
  }
}
async function submitIndexNow(opts) {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const res = await fetchImpl("https://api.indexnow.org/IndexNow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: opts.host,
      key: opts.key,
      keyLocation: `https://${opts.host}/${opts.key}.txt`,
      urlList: opts.urls
    })
  });
  return {
    status: res.status,
    accepted: res.status === 200 || res.status === 202
  };
}
function createStripeAdapter(secretKey, fetchImpl = fetch) {
  const base = "https://api.stripe.com/v1";
  const formHeaders = {
    authorization: `Bearer ${secretKey}`,
    "content-type": "application/x-www-form-urlencoded"
  };
  return {
    async createProductAndPrice(opts) {
      const prodBody = new URLSearchParams({ name: opts.name });
      const prod = await fetchJson(`${base}/products`, { method: "POST", headers: formHeaders, body: prodBody }, fetchImpl);
      const priceBody = new URLSearchParams({
        product: prod.id,
        unit_amount: String(Math.round(opts.amountUsd * 100)),
        currency: "usd"
      });
      if (opts.interval !== "one_time") {
        priceBody.set("recurring[interval]", opts.interval);
      }
      const price = await fetchJson(`${base}/prices`, { method: "POST", headers: formHeaders, body: priceBody }, fetchImpl);
      return { product_id: prod.id, price_id: price.id };
    },
    async ensureWebhookEndpoint(opts) {
      const list = await fetchJson(`${base}/webhook_endpoints?limit=50`, { method: "GET", headers: { authorization: `Bearer ${secretKey}` } }, fetchImpl);
      const existing = list.data?.find((e) => e.url === opts.url);
      if (existing) {
        return { id: existing.id, url: existing.url, created: false };
      }
      const body = new URLSearchParams({ url: opts.url });
      for (const evt of opts.events) {
        body.append("enabled_events[]", evt);
      }
      const created = await fetchJson(`${base}/webhook_endpoints`, { method: "POST", headers: formHeaders, body }, fetchImpl);
      return { id: created.id, url: created.url, secret: created.secret, created: true };
    }
  };
}
function createNeonAdapter(apiKey, fetchImpl = fetch) {
  const base = "https://console.neon.tech/api/v2";
  const headers = {
    authorization: `Bearer ${apiKey}`,
    "content-type": "application/json",
    accept: "application/json"
  };
  return {
    async createProject(opts) {
      const body = {
        project: {
          name: opts.name,
          ...opts.regionId ? { region_id: opts.regionId } : {}
        }
      };
      const res = await fetchJson(`${base}/projects`, { method: "POST", headers, body: JSON.stringify(body) }, fetchImpl);
      const projectId = res.project?.id ?? "";
      const name = res.project?.name ?? opts.name;
      const databaseUrl = res.connection_uris?.[0]?.connection_uri ?? "";
      if (!projectId || !databaseUrl) {
        throw new ProviderError(502, "Neon response missing project id or connection URI.");
      }
      return { project_id: projectId, name, database_url: databaseUrl };
    }
  };
}

// packages/core/dist/templates.js
import fs5 from "fs";
import path5 from "path";
import { fileURLToPath as fileURLToPath2 } from "url";
function findAssetRoot() {
  const __dirname = path5.dirname(fileURLToPath2(import.meta.url));
  const candidates = [
    path5.resolve(__dirname, "../assets"),
    path5.resolve(__dirname, "../../cli/assets"),
    path5.resolve(__dirname, "../../.."),
    path5.resolve(__dirname, "../../../..")
  ];
  for (const dir of candidates) {
    if (fs5.existsSync(path5.join(dir, "templates/next-saas"))) {
      return dir;
    }
  }
  return path5.resolve(__dirname, "../../..");
}
function resolveTemplateDir(templateName) {
  const root = findAssetRoot();
  const dir = path5.join(root, "templates", templateName);
  if (!fs5.existsSync(dir)) {
    throw new Error(`Template "${templateName}" not found at ${dir}`);
  }
  return dir;
}
function resolveSkillDir() {
  const root = findAssetRoot();
  const dir = path5.join(root, "skills", "okship");
  if (!fs5.existsSync(dir)) {
    throw new Error(`Skill directory not found at ${dir}`);
  }
  return dir;
}
var TEXT_EXTS = /* @__PURE__ */ new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".json",
  ".md",
  ".txt",
  ".xml",
  ".css",
  ".html",
  ".yml",
  ".yaml",
  ".env",
  ".example",
  ".gitignore"
]);
function copyTemplateInterpolated(srcDir, destDir, vars) {
  const created = [];
  const walk = (from, to) => {
    fs5.mkdirSync(to, { recursive: true });
    for (const entry of fs5.readdirSync(from, { withFileTypes: true })) {
      const srcPath = path5.join(from, entry.name);
      const destName = entry.name === "_gitignore" ? ".gitignore" : entry.name;
      const destPath = path5.join(to, destName);
      if (entry.isDirectory()) {
        walk(srcPath, destPath);
      } else if (entry.isFile()) {
        const ext = path5.extname(destName);
        if (TEXT_EXTS.has(ext) || destName === ".gitignore" || destName.startsWith(".env")) {
          let content = fs5.readFileSync(srcPath, "utf8");
          for (const [k, v] of Object.entries(vars)) {
            content = content.replaceAll(`{{${k}}}`, v);
          }
          fs5.writeFileSync(destPath, content, "utf8");
        } else {
          fs5.copyFileSync(srcPath, destPath);
        }
        created.push(destPath);
      }
    }
  };
  walk(srcDir, destDir);
  return created;
}

// packages/core/dist/modules.js
import crypto3 from "crypto";
import fs6 from "fs";
import path6 from "path";

// packages/core/dist/modules-advanced.js
function joinPosix(...parts) {
  return parts.filter(Boolean).join("/");
}
function buildAdvancedModuleFiles(moduleName, ctx) {
  const files = [];
  const deps = {};
  const devDeps = {};
  const envEntries = {};
  const warnings = [];
  const humanActions = [];
  const sitemapAdditions = [];
  if (moduleName === "credits") {
    const creditsCode = ctx.hasDb ? `import crypto from 'node:crypto';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { creditBalances, creditTransactions } from '@/db/schema';

export const FREE_STARTER_CREDITS = 25;

export interface CreditTransactionRecord {
  id: string;
  delta: number;
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

const _g = globalThis as unknown as {
  __okshipCreditsStore?: {
    balances: Map<string, number>;
    tx: Map<string, CreditTransactionRecord[]>;
  };
};
const _store = (_g.__okshipCreditsStore ??= {
  balances: new Map<string, number>(),
  tx: new Map<string, CreditTransactionRecord[]>()
});
const memBalances = _store.balances;
const memTx = _store.tx;

function ensureMem(userId: string): number {
  if (!memBalances.has(userId)) {
    memBalances.set(userId, FREE_STARTER_CREDITS);
    memTx.set(userId, [
      {
        id: \`crx_init_\${crypto.randomBytes(4).toString('hex')}\`,
        delta: FREE_STARTER_CREDITS,
        reason: 'starter.grant',
        referenceId: null,
        createdAt: new Date().toISOString()
      }
    ]);
  }
  return memBalances.get(userId)!;
}

export async function getCreditBalance(userId: string): Promise<{ balance: number; persisted: boolean }> {
  if (!isDbConfigured()) {
    return { balance: ensureMem(userId), persisted: false };
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(creditBalances)
    .where(eq(creditBalances.userId, userId))
    .limit(1);
  if (rows[0]) {
    return { balance: rows[0].balance, persisted: true };
  }
  const inserted = await db
    .insert(creditBalances)
    .values({
      userId,
      balance: FREE_STARTER_CREDITS,
      lifetimeGranted: FREE_STARTER_CREDITS
    })
    .onConflictDoNothing({ target: creditBalances.userId })
    .returning();
  if (inserted[0]) {
    await db.insert(creditTransactions).values({
      id: \`crx_\${crypto.randomBytes(8).toString('hex')}\`,
      userId,
      delta: FREE_STARTER_CREDITS,
      reason: 'starter.grant',
      referenceId: null
    });
    return { balance: inserted[0].balance, persisted: true };
  }
  const retry = await db.select().from(creditBalances).where(eq(creditBalances.userId, userId)).limit(1);
  return { balance: retry[0]?.balance ?? FREE_STARTER_CREDITS, persisted: true };
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: string,
  referenceId?: string | null
): Promise<{ balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  if (!isDbConfigured()) {
    const next = ensureMem(userId) + safeAmount;
    memBalances.set(userId, next);
    const list = memTx.get(userId) ?? [];
    list.unshift({
      id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
      delta: safeAmount,
      reason,
      referenceId: referenceId ?? null,
      createdAt: new Date().toISOString()
    });
    memTx.set(userId, list.slice(0, 50));
    return { balance: next };
  }
  await getCreditBalance(userId);
  const db = getDb();
  const updated = await db
    .update(creditBalances)
    .set({
      balance: sql\`\${creditBalances.balance} + \${safeAmount}\`,
      lifetimeGranted: sql\`\${creditBalances.lifetimeGranted} + \${safeAmount}\`,
      updatedAt: new Date()
    })
    .where(eq(creditBalances.userId, userId))
    .returning({ balance: creditBalances.balance });
  await db.insert(creditTransactions).values({
    id: \`crx_\${crypto.randomBytes(8).toString('hex')}\`,
    userId,
    delta: safeAmount,
    reason,
    referenceId: referenceId ?? null
  });
  return { balance: updated[0]?.balance ?? safeAmount };
}

export async function deductCredits(
  userId: string,
  amount: number,
  reason: string
): Promise<{ ok: boolean; balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  if (!isDbConfigured()) {
    const cur = ensureMem(userId);
    if (cur < safeAmount) return { ok: false, balance: cur };
    const next = cur - safeAmount;
    memBalances.set(userId, next);
    const list = memTx.get(userId) ?? [];
    list.unshift({
      id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
      delta: -safeAmount,
      reason,
      referenceId: null,
      createdAt: new Date().toISOString()
    });
    memTx.set(userId, list.slice(0, 50));
    return { ok: true, balance: next };
  }
  await getCreditBalance(userId);
  const db = getDb();
  // Atomic conditional decrement prevents race-condition double spend
  const updated = await db
    .update(creditBalances)
    .set({
      balance: sql\`\${creditBalances.balance} - \${safeAmount}\`,
      updatedAt: new Date()
    })
    .where(and(eq(creditBalances.userId, userId), gte(creditBalances.balance, safeAmount)))
    .returning({ balance: creditBalances.balance });
  if (!updated[0]) {
    const cur = await getCreditBalance(userId);
    return { ok: false, balance: cur.balance };
  }
  await db.insert(creditTransactions).values({
    id: \`crx_\${crypto.randomBytes(8).toString('hex')}\`,
    userId,
    delta: -safeAmount,
    reason,
    referenceId: null
  });
  return { ok: true, balance: updated[0].balance };
}

export async function listCreditTransactions(
  userId: string,
  limit = 15
): Promise<CreditTransactionRecord[]> {
  if (!isDbConfigured()) {
    ensureMem(userId);
    return (memTx.get(userId) ?? []).slice(0, limit);
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    delta: r.delta,
    reason: r.reason,
    referenceId: r.referenceId ?? null,
    createdAt: r.createdAt.toISOString()
  }));
}
` : `import crypto from 'node:crypto';

export const FREE_STARTER_CREDITS = 25;

export interface CreditTransactionRecord {
  id: string;
  delta: number;
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

const _g = globalThis as unknown as {
  __okshipCreditsStore?: {
    balances: Map<string, number>;
    tx: Map<string, CreditTransactionRecord[]>;
  };
};
const _store = (_g.__okshipCreditsStore ??= {
  balances: new Map<string, number>(),
  tx: new Map<string, CreditTransactionRecord[]>()
});
const memBalances = _store.balances;
const memTx = _store.tx;

function ensureMem(userId: string): number {
  if (!memBalances.has(userId)) {
    memBalances.set(userId, FREE_STARTER_CREDITS);
    memTx.set(userId, [
      {
        id: \`crx_init_\${crypto.randomBytes(4).toString('hex')}\`,
        delta: FREE_STARTER_CREDITS,
        reason: 'starter.grant',
        referenceId: null,
        createdAt: new Date().toISOString()
      }
    ]);
  }
  return memBalances.get(userId)!;
}

export async function getCreditBalance(userId: string): Promise<{ balance: number; persisted: boolean }> {
  return { balance: ensureMem(userId), persisted: false };
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: string,
  referenceId?: string | null
): Promise<{ balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  const next = ensureMem(userId) + safeAmount;
  memBalances.set(userId, next);
  const list = memTx.get(userId) ?? [];
  list.unshift({
    id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
    delta: safeAmount,
    reason,
    referenceId: referenceId ?? null,
    createdAt: new Date().toISOString()
  });
  memTx.set(userId, list.slice(0, 50));
  return { balance: next };
}

export async function deductCredits(
  userId: string,
  amount: number,
  reason: string
): Promise<{ ok: boolean; balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  const cur = ensureMem(userId);
  if (cur < safeAmount) return { ok: false, balance: cur };
  const next = cur - safeAmount;
  memBalances.set(userId, next);
  const list = memTx.get(userId) ?? [];
  list.unshift({
    id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
    delta: -safeAmount,
    reason,
    referenceId: null,
    createdAt: new Date().toISOString()
  });
  memTx.set(userId, list.slice(0, 50));
  return { ok: true, balance: next };
}

export async function listCreditTransactions(
  userId: string,
  limit = 15
): Promise<CreditTransactionRecord[]> {
  ensureMem(userId);
  return (memTx.get(userId) ?? []).slice(0, limit);
}
`;
    files.push({ rel: joinPosix(ctx.srcPrefix, "lib/credits.ts"), content: creditsCode });
    const authImport = ctx.hasAuth ? `import { getAuth } from '@/lib/auth';
` : "";
    const billingImport = ctx.hasBilling ? `import { createCheckoutUrl } from '@/lib/billing';
` : "";
    const userResolve = ctx.hasAuth ? `  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const userId = session.user.id;
  const customerEmail = session.user.email;
` : `  const userId = 'demo-user';
  const customerEmail: string | undefined = undefined;
`;
    const postTopup = ctx.hasBilling ? `  try {
    const result = await createCheckoutUrl({
      userId,
      customerEmail,
      mode: 'payment',
      successUrl: \`\${req.nextUrl.origin}/dashboard?credits=purchased\`,
      cancelUrl: \`\${req.nextUrl.origin}/dashboard?credits=cancelled\`
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }` : `  return NextResponse.json({ error: 'Install billing module (okship add billing --json) to enable credit pack checkout.' }, { status: 400 });`;
    files.push({
      rel: joinPosix(ctx.appRoot, "api/credits/route.ts"),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { getCreditBalance, listCreditTransactions } from '@/lib/credits';
${authImport}${billingImport}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
${userResolve}  const { balance, persisted } = await getCreditBalance(userId);
  const transactions = await listCreditTransactions(userId, 15);
  return NextResponse.json({ balance, persisted, transactions });
}

export async function POST(req: NextRequest) {
${userResolve}${postTopup}
}
`
    });
    files.push({
      rel: joinPosix(ctx.srcPrefix, "components/CreditsCard.tsx"),
      content: `'use client';

import { useEffect, useState } from 'react';

interface CreditTx {
  id: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export function CreditsCard() {
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<CreditTx[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch('/api/credits')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { balance?: number; transactions?: CreditTx[] } | null) => {
        if (d && typeof d.balance === 'number') {
          setBalance(d.balance);
          setTransactions(d.transactions ?? []);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  if (balance === null) return null;

  const buyCredits = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/credits', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? 'Credit checkout is not configured yet.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#667085]">AI Credits</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white">{balance} credits</div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={buyCredits}
          className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy ? 'Redirecting\u2026' : 'Buy 500 Credits'}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
      {transactions.length > 0 && (
        <div className="mt-4 divide-y divide-[#1d222c] border-t border-[#232832] pt-3 text-xs">
          {transactions.slice(0, 5).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between py-2">
              <span className="font-mono text-[#98a1b0]">{tx.reason}</span>
              <span className={tx.delta >= 0 ? 'font-mono text-[#6ee7b7]' : 'font-mono text-[#fbbf24]'}>
                {tx.delta >= 0 ? \`+\${tx.delta}\` : tx.delta}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
`
    });
    if (!ctx.hasDb) {
      warnings.push("db module not detected \u2014 credits currently use an in-memory dev ledger until db is added.");
    }
    humanActions.push("Run `npx drizzle-kit push` after configuring DATABASE_URL to create credit_balances and credit_transactions tables.");
  } else if (moduleName === "ai") {
    envEntries["OPENROUTER_API_KEY"] = "";
    envEntries["OPENAI_API_KEY"] = "";
    envEntries["AI_MODEL"] = "openrouter/free";
    files.push({
      rel: joinPosix(ctx.srcPrefix, "lib/ai.ts"),
      content: `export async function streamAiCompletion(prompt: string): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const model = process.env.AI_MODEL || (openrouterKey ? 'openrouter/free' : 'gpt-4o-mini');
  const maxTokens = Number(process.env.AI_MAX_TOKENS || 1024);

  const endpoint = openrouterKey
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : openaiKey
      ? 'https://api.openai.com/v1/chat/completions'
      : null;
  const apiKey = openrouterKey || openaiKey;

  if (!endpoint || !apiKey) {
    const demoText = \`[${ctx.brand} local dev preview \u2014 set OPENROUTER_API_KEY or OPENAI_API_KEY in .env.local for live LLM responses]\\n\\nPrompt received: "\${prompt.slice(0, 240)}"\\n\\nReady for production streaming with automatic credit metering.\`;
    const chunks = demoText.match(/.{1,24}/g) ?? [demoText];
    return new ReadableStream<Uint8Array>({
      async start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
          await new Promise((r) => setTimeout(r, 12));
        }
        controller.close();
      }
    });
  }

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: \`Bearer \${apiKey}\`,
      'content-type': 'application/json',
      ...(openrouterKey ? { 'HTTP-Referer': 'https://${ctx.domain}', 'X-Title': '${ctx.brand}' } : {})
    },
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: 'You are a concise, helpful assistant inside ${ctx.brand}. Answer directly without lengthy preamble.' },
        { role: 'user', content: prompt }
      ]
    })
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => '');
    throw new Error(\`AI provider returned HTTP \${upstream.status}\${errText ? ': ' + errText.slice(0, 180) : ''}\`);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\\n');
        buffer = lines.pop() ?? '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') {
            controller.close();
            return;
          }
          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const text = parsed.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(text));
          } catch {
            // ignore malformed SSE fragment
          }
        }
      }
    }
  });
}
`
    });
    const authImport = ctx.hasAuth ? `import { getAuth } from '@/lib/auth';
` : "";
    const creditsImport = ctx.hasCredits ? `import { deductCredits } from '@/lib/credits';
` : "";
    const authGuard = ctx.hasAuth ? `  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const userId = session.user.id;
` : `  const userId = 'demo-user';
`;
    const creditsGuard = ctx.hasCredits ? `  const charged = await deductCredits(userId, 1, 'ai.generate');
  if (!charged.ok) {
    return NextResponse.json(
      { error: 'Out of AI credits. Upgrade or purchase a credit pack.', balance: charged.balance },
      { status: 402 }
    );
  }
  const remainingHeader: Record<string, string> = { 'x-credits-remaining': String(charged.balance) };
` : `  void userId;
  const remainingHeader: Record<string, string> = {};
`;
    files.push({
      rel: joinPosix(ctx.appRoot, "api/ai/generate/route.ts"),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { streamAiCompletion } from '@/lib/ai';
${authImport}${creditsImport}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
${authGuard}  void userId;
  return NextResponse.json({
    enabled: true,
    model: process.env.AI_MODEL || (process.env.OPENROUTER_API_KEY ? 'openrouter/free' : 'gpt-4o-mini'),
    live: Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY)
  });
}

export async function POST(req: NextRequest) {
${authGuard}  const body = (await req.json().catch(() => ({}))) as { prompt?: string };
  const prompt = (body.prompt ?? '').trim();
  if (!prompt || prompt.length > 4000) {
    return NextResponse.json({ error: 'Provide a prompt between 1 and 4000 characters.' }, { status: 400 });
  }
${creditsGuard}  try {
    const stream = await streamAiCompletion(prompt);
    return new Response(stream, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-cache',
        ...remainingHeader
      }
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
`
    });
    files.push({
      rel: joinPosix(ctx.srcPrefix, "components/AiPlayground.tsx"),
      content: `'use client';

import { useState, type FormEvent } from 'react';

export function AiPlayground() {
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [remaining, setRemaining] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setBusy(true);
    setError(null);
    setOutput('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() })
      });
      const rem = res.headers.get('x-credits-remaining');
      if (rem !== null) setRemaining(rem);
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? \`Request failed (HTTP \${res.status})\`);
        return;
      }
      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">AI Streaming Playground</h2>
        {remaining !== null && (
          <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#6ee7b7]">
            {remaining} credits left
          </span>
        )}
      </div>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask your AI workflow to generate copy, code, or analysis..."
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] p-3 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy ? 'Streaming\u2026' : 'Generate (1 credit)'}
        </button>
      </form>
      {error && <p className="mt-3 text-xs text-[#fca5a5]">{error}</p>}
      {output && (
        <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-[#232832] bg-[#0b0d10] p-4 font-mono text-xs leading-relaxed text-[#d4d4d8]">
          {output}
        </pre>
      )}
    </section>
  );
}
`
    });
    humanActions.push("Set OPENROUTER_API_KEY or OPENAI_API_KEY in .env.local (local dev mock stream works without a key).");
  } else if (moduleName === "admin") {
    envEntries["ADMIN_EMAILS"] = `founder@${ctx.domain}`;
    files.push({
      rel: joinPosix(ctx.srcPrefix, "lib/admin.ts"),
      content: `export function isAdminUser(u: { email?: string | null; role?: string | null }): boolean {
  if (u.role === 'admin') return true;
  const email = (u.email ?? '').trim().toLowerCase();
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email);
}
`
    });
    const authImport = ctx.hasAuth ? `import { getAuth } from '@/lib/auth';
` : "";
    const dbImports = ctx.hasDb ? `import { count, desc, eq, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { leads, orders, subscriptions, user, webhookEvents } from '@/db/schema';
` : "";
    const authCheck = ctx.hasAuth ? `  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const role = (session.user as { role?: string }).role ?? null;
  if (!isAdminUser({ email: session.user.email, role })) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
` : `  if (!isAdminUser({ email: req.headers.get('x-admin-email') })) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 401 });
  }
`;
    const dbQueryBlock = ctx.hasDb ? `  if (isDbConfigured()) {
    const db = getDb();
    const [uCnt, subCnt, ordCnt, revRow, leadCnt, whCnt, recentLeads, recentOrders] = await Promise.all([
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, 'active')),
      db.select({ n: count() }).from(orders),
      db.select({ total: sql<string>\`coalesce(sum(\${orders.amountUsd}), 0)\` }).from(orders),
      db.select({ n: count() }).from(leads),
      db.select({ n: count() }).from(webhookEvents),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(50),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(25)
    ]);

    if (req.nextUrl.searchParams.get('format') === 'csv') {
      const csvLines = ['email,source,created_at', ...recentLeads.map((l) => \`"\${l.email.replace(/"/g, '""')}","\${l.source}","\${l.createdAt.toISOString()}"\`)];
      return new Response(csvLines.join('\\n') + '\\n', {
        status: 200,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="leads.csv"'
        }
      });
    }

    return NextResponse.json({
      persisted: true,
      kpis: {
        users: uCnt[0]?.n ?? 0,
        active_subscriptions: subCnt[0]?.n ?? 0,
        orders: ordCnt[0]?.n ?? 0,
        revenue_usd: Number(revRow[0]?.total ?? 0).toFixed(2),
        leads: leadCnt[0]?.n ?? 0,
        webhook_events: whCnt[0]?.n ?? 0
      },
      recent_leads: recentLeads,
      recent_orders: recentOrders
    });
  }
` : "";
    files.push({
      rel: joinPosix(ctx.appRoot, "api/admin/overview/route.ts"),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { isAdminUser } from '@/lib/admin';
${authImport}${dbImports}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface DevStore {
  leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
  orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
  webhookIds: Set<string>;
}

function getDevStore(): DevStore {
  const g = globalThis as unknown as { __okshipDevData?: DevStore };
  return (g.__okshipDevData ??= { leads: [], orders: [], webhookIds: new Set<string>() });
}

export async function GET(req: NextRequest) {
${authCheck}${dbQueryBlock}  const dev = getDevStore();
  if (req.nextUrl.searchParams.get('format') === 'csv') {
    const csvLines = [
      'email,source,created_at',
      ...dev.leads.map((l) => \`"\${l.email.replace(/"/g, '""')}","\${l.source}","\${l.createdAt}"\`)
    ];
    return new Response(csvLines.join('\\n') + '\\n', {
      status: 200,
      headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="leads.csv"' }
    });
  }
  const devRev = dev.orders.reduce((sum, o) => sum + Number(o.amountUsd || 0), 0);
  return NextResponse.json({
    persisted: false,
    kpis: {
      users: 1,
      active_subscriptions: dev.orders.length > 0 ? 1 : 0,
      orders: dev.orders.length,
      revenue_usd: devRev.toFixed(2),
      leads: dev.leads.length,
      webhook_events: dev.webhookIds.size
    },
    recent_leads: dev.leads,
    recent_orders: dev.orders
  });
}
`
    });
    const grantImports = ctx.hasDb && ctx.hasCredits ? `import { eq } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { user } from '@/db/schema';
import { grantCredits } from '@/lib/credits';
` : ctx.hasCredits ? `import { grantCredits } from '@/lib/credits';
` : "";
    const grantBody = ctx.hasDb && ctx.hasCredits ? `  if (!isDbConfigured()) {
    const targetId = (body.userId ?? email).trim();
    const res = await grantCredits(targetId, amount, reason);
    return NextResponse.json({ ok: true, persisted: false, email, balance: res.balance });
  }
  const found = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!found[0]) {
    return NextResponse.json({ error: \`No user found with email \${email}\` }, { status: 404 });
  }
  const res = await grantCredits(found[0].id, amount, reason);
  return NextResponse.json({ ok: true, persisted: true, email, balance: res.balance });` : ctx.hasCredits ? `  const res = await grantCredits((body.userId ?? email).trim(), amount, reason);
  return NextResponse.json({ ok: true, persisted: false, email, balance: res.balance });` : `  return NextResponse.json({ error: 'Install credits module (okship add credits --json) to grant credits.' }, { status: 400 });`;
    files.push({
      rel: joinPosix(ctx.appRoot, "api/admin/credits/route.ts"),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { isAdminUser } from '@/lib/admin';
${authImport}${grantImports}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
${authCheck}  const body = (await req.json().catch(() => ({}))) as { email?: string; userId?: string; amount?: number; reason?: string };
  const email = (body.email ?? '').trim().toLowerCase();
  const amount = Number(body.amount ?? 0);
  const reason = (body.reason ?? 'admin.grant').slice(0, 80);
  if (!email || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Provide a valid email and positive amount.' }, { status: 400 });
  }
${grantBody}
}
`
    });
    files.push({
      rel: joinPosix(ctx.srcPrefix, "components/AdminGrantCreditsForm.tsx"),
      content: `'use client';

import { useState, type FormEvent } from 'react';

export function AdminGrantCreditsForm() {
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('100');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/credits', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), amount: Number(amount), reason: 'admin.grant' })
      });
      const data = (await res.json().catch(() => ({}))) as { balance?: number; error?: string };
      if (!res.ok) {
        setStatus(data.error ?? \`Error HTTP \${res.status}\`);
      } else {
        setStatus(\`Granted \${amount} credits to \${email} (new balance: \${data.balance})\`);
        setEmail('');
      }
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="user@company.com"
        className="flex-1 rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 text-xs text-white placeholder-[#667085]"
      />
      <input
        type="number"
        min={1}
        required
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="w-28 rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 font-mono text-xs text-white"
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
      >
        {busy ? 'Granting\u2026' : 'Grant Credits'}
      </button>
      {status && <p className="text-xs text-[#98a1b0] sm:self-center">{status}</p>}
    </form>
  );
}
`
    });
    const adminPageAuthImports = ctx.hasAuth ? `import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/lib/auth';
import { isAdminUser } from '@/lib/admin';
` : "";
    const adminPageDbImports = ctx.hasDb ? `import { count, desc, eq, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { leads, orders, subscriptions, user, webhookEvents } from '@/db/schema';
` : "";
    const adminAuthGate = ctx.hasAuth ? `  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/login?next=/admin');
  const role = (session.user as { role?: string }).role ?? null;
  if (!isAdminUser({ email: session.user.email, role })) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-xl font-semibold text-white">403 \u2014 Admin Access Required</h1>
        <p className="mt-2 text-sm text-[#98a1b0]">
          Add <code className="font-mono text-white">{session.user.email}</code> to <code className="font-mono text-white">ADMIN_EMAILS</code> in <code className="font-mono text-white">.env.local</code>.
        </p>
        <Link href="/dashboard" className="mt-6 inline-block text-xs text-[#10b981] hover:underline">\u2190 Back to dashboard</Link>
      </main>
    );
  }
` : "";
    const adminDataLoad = ctx.hasDb ? `  let kpis = { users: 0, activeSubs: 0, orders: 0, revenueUsd: '0.00', leads: 0, webhooks: 0 };
  let recentLeads: Array<{ id: string; email: string; source: string; createdAt: Date | string }> = [];
  let recentOrders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: Date | string }> = [];
  if (isDbConfigured()) {
    const db = getDb();
    const [uCnt, sCnt, oCnt, rRow, lCnt, wCnt, rLeads, rOrders] = await Promise.all([
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, 'active')),
      db.select({ n: count() }).from(orders),
      db.select({ total: sql<string>\`coalesce(sum(\${orders.amountUsd}), 0)\` }).from(orders),
      db.select({ n: count() }).from(leads),
      db.select({ n: count() }).from(webhookEvents),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(20),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(20)
    ]);
    kpis = {
      users: uCnt[0]?.n ?? 0,
      activeSubs: sCnt[0]?.n ?? 0,
      orders: oCnt[0]?.n ?? 0,
      revenueUsd: Number(rRow[0]?.total ?? 0).toFixed(2),
      leads: lCnt[0]?.n ?? 0,
      webhooks: wCnt[0]?.n ?? 0
    };
    recentLeads = rLeads;
    recentOrders = rOrders;
  } else {
    const g = globalThis as unknown as {
      __okshipDevData?: {
        leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
        orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
        webhookIds: Set<string>;
      };
    };
    const dev = g.__okshipDevData;
    if (dev) {
      const devRev = dev.orders.reduce((s, o) => s + Number(o.amountUsd || 0), 0);
      kpis = {
        users: 1,
        activeSubs: dev.orders.length > 0 ? 1 : 0,
        orders: dev.orders.length,
        revenueUsd: devRev.toFixed(2),
        leads: dev.leads.length,
        webhooks: dev.webhookIds.size
      };
      recentLeads = dev.leads;
      recentOrders = dev.orders;
    }
  }
` : `  const kpis = { users: 0, activeSubs: 0, orders: 0, revenueUsd: '0.00', leads: 0, webhooks: 0 };
  const recentLeads: Array<{ id: string; email: string; source: string; createdAt: Date | string }> = [];
  const recentOrders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: Date | string }> = [];
`;
    files.push({
      rel: joinPosix(ctx.appRoot, "admin/page.tsx"),
      content: `import Link from 'next/link';
import { AdminGrantCreditsForm } from '@/components/AdminGrantCreditsForm';
${adminPageAuthImports}${adminPageDbImports}
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
${adminAuthGate}${adminDataLoad}  const cards = [
    { label: 'Total Users', value: String(kpis.users) },
    { label: 'Active Pro', value: String(kpis.activeSubs) },
    { label: 'Revenue (USD)', value: '$' + kpis.revenueUsd },
    { label: 'Captured Leads', value: String(kpis.leads) }
  ];

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232832] pb-5">
        <div>
          <Link href="/dashboard" className="font-mono text-xs text-[#667085] hover:text-white">\u2190 Workspace</Link>
          <h1 className="mt-1 text-2xl font-semibold text-white">${ctx.brand} Founder Admin</h1>
        </div>
        <a
          href="/api/admin/overview?format=csv"
          className="rounded-lg border border-[#232832] px-3 py-1.5 font-mono text-xs text-white hover:border-[#10b981]"
        >
          Export Leads CSV
        </a>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <div className="text-xs text-[#98a1b0]">{c.label}</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-white">{c.value}</div>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
        <h2 className="text-sm font-semibold text-white">Grant Bonus Credits</h2>
        <AdminGrantCreditsForm />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <h2 className="text-sm font-semibold text-white">Recent Leads ({recentLeads.length})</h2>
          <div className="mt-3 space-y-2 text-xs">
            {recentLeads.length === 0 ? (
              <p className="text-[#667085]">No leads captured yet.</p>
            ) : (
              recentLeads.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg border border-[#232832] bg-[#0b0d10] px-3 py-2">
                  <span className="text-white">{l.email}</span>
                  <span className="font-mono text-[#667085]">{l.source}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <h2 className="text-sm font-semibold text-white">Recent Orders ({recentOrders.length})</h2>
          <div className="mt-3 space-y-2 text-xs">
            {recentOrders.length === 0 ? (
              <p className="text-[#667085]">No paid orders recorded yet.</p>
            ) : (
              recentOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border border-[#232832] bg-[#0b0d10] px-3 py-2">
                  <span className="text-white">{o.customerEmail ?? o.provider}</span>
                  <span className="font-mono text-[#6ee7b7]">\${o.amountUsd} \xB7 {o.status}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
`
    });
    humanActions.push(`Set ADMIN_EMAILS in .env.local / Vercel to grant access to /admin.`);
  }
  return { files, deps, devDeps, envEntries, warnings, humanActions, sitemapAdditions };
}

// packages/core/dist/modules.js
var AVAILABLE_MODULES = [
  "ui",
  "db",
  "auth",
  "billing",
  "email",
  "blog",
  "credits",
  "ai",
  "admin"
];
function upsertEnvLocal(cwd, entries, opts) {
  const envPath = path6.join(cwd, ".env.local");
  const existingLines = fs6.existsSync(envPath) ? fs6.readFileSync(envPath, "utf8").split(/\r?\n/) : [];
  const lineIndexByKey = /* @__PURE__ */ new Map();
  const existingValByKey = /* @__PURE__ */ new Map();
  existingLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("="))
      return;
    const eq = trimmed.indexOf("=");
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (k) {
      lineIndexByKey.set(k, idx);
      existingValByKey.set(k, v);
    }
  });
  const writtenKeys = [];
  const nextLines = [...existingLines];
  while (nextLines.length > 0 && nextLines[nextLines.length - 1] === "") {
    nextLines.pop();
  }
  for (const [k, v] of Object.entries(entries)) {
    const hasIdx = lineIndexByKey.has(k);
    const existingVal = existingValByKey.get(k) ?? "";
    if (hasIdx && existingVal.length > 0 && !opts?.overwrite) {
      continue;
    }
    const line = `${k}=${v}`;
    if (hasIdx) {
      nextLines[lineIndexByKey.get(k)] = line;
    } else {
      nextLines.push(line);
    }
    writtenKeys.push(k);
  }
  if (writtenKeys.length > 0) {
    fs6.mkdirSync(cwd, { recursive: true });
    fs6.writeFileSync(envPath, nextLines.join("\n") + "\n", { encoding: "utf8", mode: 384 });
    try {
      fs6.chmodSync(envPath, 384);
    } catch {
    }
  }
  return writtenKeys;
}
function detectAppRoot(cwd) {
  if (fs6.existsSync(path6.join(cwd, "src", "app")))
    return "src/app";
  if (fs6.existsSync(path6.join(cwd, "app")))
    return "app";
  return "src/app";
}
function detectSrcPrefix(cwd) {
  if (fs6.existsSync(path6.join(cwd, "src")))
    return "src";
  if (fs6.existsSync(path6.join(cwd, "app")))
    return "";
  return "src";
}
function joinPosix2(...parts) {
  return parts.filter(Boolean).join("/");
}
function writeRelSafe(cwd, rel, content, written, conflicts, opts) {
  const full = path6.join(cwd, rel);
  if (opts?.protectExisting && !opts.force && fs6.existsSync(full)) {
    const existing = fs6.readFileSync(full, "utf8");
    if (existing !== content) {
      const ext = path6.extname(rel);
      const sidecar = rel.slice(0, -ext.length) + ".okship" + ext;
      const sidecarFull = path6.join(cwd, sidecar);
      fs6.mkdirSync(path6.dirname(sidecarFull), { recursive: true });
      fs6.writeFileSync(sidecarFull, content, "utf8");
      conflicts.push(`${rel} already exists \u2014 wrote ${sidecar} instead (pass --force to overwrite)`);
      written.push(sidecar);
      return;
    }
    return;
  }
  fs6.mkdirSync(path6.dirname(full), { recursive: true });
  fs6.writeFileSync(full, content, "utf8");
  written.push(rel);
}
function mergePackageDeps(cwd, deps, devDeps, scripts) {
  const pkgPath = path6.join(cwd, "package.json");
  const depsAdded = {};
  const devDepsAdded = {};
  if (!fs6.existsSync(pkgPath))
    return { depsAdded, devDepsAdded };
  const pkg = JSON.parse(fs6.readFileSync(pkgPath, "utf8"));
  pkg.scripts = pkg.scripts ?? {};
  pkg.dependencies = pkg.dependencies ?? {};
  pkg.devDependencies = pkg.devDependencies ?? {};
  for (const [k, v] of Object.entries(scripts ?? {})) {
    if (!pkg.scripts[k]) {
      pkg.scripts[k] = v;
    }
  }
  for (const [k, v] of Object.entries(deps)) {
    if (!pkg.dependencies[k]) {
      pkg.dependencies[k] = v;
      depsAdded[k] = v;
    }
  }
  for (const [k, v] of Object.entries(devDeps)) {
    if (!pkg.devDependencies[k]) {
      pkg.devDependencies[k] = v;
      devDepsAdded[k] = v;
    }
  }
  fs6.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
  return { depsAdded, devDepsAdded };
}
function appendEnvExample(cwd, entries) {
  const envPath = path6.join(cwd, ".env.example");
  const existing = fs6.existsSync(envPath) ? fs6.readFileSync(envPath, "utf8") : "";
  const existingKeys = new Set(existing.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && l.includes("=")).map((l) => l.split("=")[0].trim()));
  const added = [];
  const lines = [];
  for (const [k, v] of Object.entries(entries)) {
    if (!existingKeys.has(k)) {
      lines.push(`${k}=${v}`);
      added.push(k);
    }
  }
  if (lines.length) {
    const prefix = existing.length && !existing.endsWith("\n") ? "\n" : "";
    fs6.writeFileSync(envPath, `${existing}${prefix}${lines.join("\n")}
`, "utf8");
  }
  return { added, existingKeys };
}
function addRouteToSitemap(cwd, appRoot, routePath) {
  const sitemapPath = path6.join(cwd, appRoot, "sitemap.ts");
  if (!fs6.existsSync(sitemapPath))
    return;
  const content = fs6.readFileSync(sitemapPath, "utf8");
  if (content.includes(routePath))
    return;
  const marker = "];";
  const idx = content.lastIndexOf(marker);
  if (idx === -1)
    return;
  const entry = `,
    { url: \`\${base}${routePath}\`, lastModified: now }`;
  const before = content.slice(0, idx).replace(/\s+$/, "");
  const updated = `${before}${entry}
  ${content.slice(idx)}`;
  fs6.writeFileSync(sitemapPath, updated, "utf8");
}
function installModule(cwd, moduleName, opts) {
  const state = readState(cwd);
  const brand = state?.brand ?? state?.project ?? "My App";
  const domain = state?.resources.domain ?? "example.com";
  const appRoot = detectAppRoot(cwd);
  const srcPrefix = detectSrcPrefix(cwd);
  const hasDb = Boolean(state?.steps["add.db"] === "done" || fs6.existsSync(path6.join(cwd, joinPosix2(srcPrefix, "db/index.ts"))));
  const hasAuth = Boolean(state?.steps["add.auth"] === "done" || fs6.existsSync(path6.join(cwd, joinPosix2(srcPrefix, "lib/auth.ts"))));
  const hasBilling = Boolean(state?.steps["add.billing"] === "done" || fs6.existsSync(path6.join(cwd, joinPosix2(srcPrefix, "lib/billing.ts"))));
  const hasCredits = Boolean(state?.steps["add.credits"] === "done" || fs6.existsSync(path6.join(cwd, joinPosix2(srcPrefix, "lib/credits.ts"))));
  const hasEmail = Boolean(state?.steps["add.email"] === "done" || fs6.existsSync(path6.join(cwd, joinPosix2(srcPrefix, "lib/email.ts"))));
  const rawTheme = opts?.theme?.toLowerCase();
  const resolvedTheme = rawTheme === "alabaster" ? "alabaster" : rawTheme === "terminal" ? "terminal" : "obsidian";
  const written = [];
  const conflicts = [];
  const warnings = [];
  const deps = {};
  const devDeps = {};
  const scriptsToAdd = {};
  const envEntries = {};
  const envLocalDefaults = {};
  const humanActions = [];
  const sitemapAdditions = [];
  let provider;
  let theme;
  const files = [];
  switch (moduleName) {
    case "ui": {
      theme = resolvedTheme;
      const isLight = theme === "alabaster";
      const isTerminal = theme === "terminal";
      const t = isLight ? {
        page: "min-h-screen bg-[#fafafa] text-[#0f172a]",
        header: "border-b border-[#e2e8f0] bg-white/80 backdrop-blur",
        footer: "border-t border-[#e2e8f0] bg-white",
        card: "rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-sm",
        cardHi: "rounded-2xl border-2 border-[#059669] bg-white p-6 shadow-md",
        heading: "text-[#0f172a]",
        muted: "text-[#475569]",
        subtle: "text-[#64748b]",
        accentText: "text-[#059669]",
        accentBtn: "rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60",
        ghostBtn: "rounded-xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0f172a] hover:border-[#059669]",
        pill: "rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-medium text-[#047857]",
        surface: "rounded-2xl border border-[#e2e8f0] bg-white p-8 shadow-sm",
        input: "flex-1 rounded-xl border border-[#cbd5e1] bg-white px-4 py-2.5 text-sm text-[#0f172a] placeholder-[#94a3b8] focus:border-[#059669] focus:outline-none",
        toggleWrap: "inline-flex rounded-xl border border-[#e2e8f0] bg-white p-1 text-xs shadow-sm",
        toggleOn: "rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white",
        toggleOff: "rounded-lg px-3 py-1.5 text-[#475569] hover:text-[#0f172a]"
      } : isTerminal ? {
        page: "min-h-screen bg-[#070b08] text-[#e4f5ea]",
        header: "border-b border-[#1c2b21] bg-[#070b08]/90 backdrop-blur",
        footer: "border-t border-[#1c2b21] bg-[#070b08]",
        card: "rounded-xl border border-[#1c2b21] bg-[#0c140f] p-6",
        cardHi: "rounded-xl border border-[#10b981] bg-[#0d1812] p-6 shadow-[0_0_24px_rgba(16,185,129,0.12)]",
        heading: "font-mono text-[#ecfdf5]",
        muted: "text-[#8da898]",
        subtle: "font-mono text-[#5b7a68]",
        accentText: "font-mono text-[#34d399]",
        accentBtn: "rounded-lg bg-[#10b981] px-5 py-2.5 font-mono text-sm font-semibold text-[#041d11] hover:bg-[#34d399] disabled:opacity-60",
        ghostBtn: "rounded-lg border border-[#24392c] bg-[#0c140f] px-5 py-2.5 font-mono text-sm font-semibold text-[#d1fae5] hover:border-[#f59e0b] hover:text-[#fcd34d]",
        pill: "rounded-md border border-[#1c3828] bg-[#0d1f15] px-2.5 py-0.5 font-mono text-xs font-medium text-[#34d399]",
        surface: "rounded-xl border border-[#1c2b21] bg-[#0c140f] p-8",
        input: "flex-1 rounded-lg border border-[#1c2b21] bg-[#070b08] px-4 py-2.5 font-mono text-sm text-[#ecfdf5] placeholder-[#5b7a68] focus:border-[#10b981] focus:outline-none",
        toggleWrap: "inline-flex rounded-lg border border-[#1c2b21] bg-[#0c140f] p-1 font-mono text-xs",
        toggleOn: "rounded-md bg-[#10b981] px-3 py-1.5 font-semibold text-[#041d11]",
        toggleOff: "rounded-md px-3 py-1.5 text-[#8da898] hover:text-[#ecfdf5]"
      } : {
        page: "min-h-screen bg-[#0b0d10] text-[#f4f4f5]",
        header: "border-b border-[#232832] bg-[#0b0d10]/85 backdrop-blur",
        footer: "border-t border-[#1d222c] bg-[#0b0d10]",
        card: "rounded-2xl border border-[#232832] bg-[#111419] p-6",
        cardHi: "rounded-2xl border border-[#10b981]/50 bg-[#111419] p-6",
        heading: "text-white",
        muted: "text-[#98a1b0]",
        subtle: "text-[#667085]",
        accentText: "text-[#6ee7b7]",
        accentBtn: "rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60",
        ghostBtn: "rounded-xl border border-[#232832] px-5 py-2.5 text-sm font-semibold text-white hover:border-[#10b981]",
        pill: "rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]",
        surface: "rounded-2xl border border-[#232832] bg-[#111419] p-8",
        input: "flex-1 rounded-xl border border-[#232832] bg-[#111419] px-4 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none",
        toggleWrap: "inline-flex rounded-xl border border-[#232832] bg-[#111419] p-1 text-xs",
        toggleOn: "rounded-lg bg-[#10b981] px-3 py-1.5 font-semibold text-[#052e16]",
        toggleOff: "rounded-lg px-3 py-1.5 text-[#98a1b0] hover:text-white"
      };
      files.push({
        rel: joinPosix2(srcPrefix, "components/CheckoutButton.tsx"),
        content: `'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function CheckoutButton({
  label = 'Upgrade to Pro',
  priceId,
  mode = 'subscription',
  className
}: {
  label?: string;
  priceId?: string;
  mode?: 'subscription' | 'payment';
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ priceId, mode })
      });
      if (res.status === 401) {
        router.push('/login?next=/pricing');
        return;
      }
      if (res.status === 404) {
        router.push('/login');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? 'Billing checkout is not configured yet.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className={
          className ??
          'mt-6 inline-block ${t.accentBtn}'
        }
      >
        {busy ? 'Redirecting\u2026' : label}
      </button>
      {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/LeadCaptureForm.tsx"),
        content: `'use client';

import { useState, type FormEvent } from 'react';

export function LeadCaptureForm({ source = 'landing' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle');
  const [message, setMessage] = useState('');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('busy');
    setMessage('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), source })
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus('err');
        setMessage(data.error ?? 'Could not save your email.');
        return;
      }
      setStatus('ok');
      setMessage(data.message ?? 'You are on the list.');
      setEmail('');
    } catch (err) {
      setStatus('err');
      setMessage((err as Error).message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@company.com"
        className="${t.input}"
      />
      <button
        type="submit"
        disabled={status === 'busy'}
        className="${t.accentBtn}"
      >
        {status === 'busy' ? 'Joining\u2026' : 'Join Early Access'}
      </button>
      {message && (
        <p className={\`w-full text-xs sm:col-span-2 \${status === 'err' ? 'text-[#fca5a5]' : '${isLight ? "text-[#047857]" : "text-[#6ee7b7]"}'}\`}>
          {message}
        </p>
      )}
    </form>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/ui/Modal.tsx"),
        content: `'use client';

import { useEffect, type ReactNode } from 'react';

export function Modal({
  open,
  title,
  onClose,
  children
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md ${t.surface} p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold ${t.heading}">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-sm ${t.muted} hover:opacity-80"
          >
            \u2715
          </button>
        </div>
        <div className="mt-4 text-sm ${t.muted}">{children}</div>
      </div>
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/ui/Toast.tsx"),
        content: `'use client';

import { useEffect } from 'react';

export function Toast({
  message,
  tone = 'success',
  onDismiss
}: {
  message: string | null;
  tone?: 'success' | 'error' | 'info';
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  const toneCls =
    tone === 'error'
      ? 'border-red-500/40 bg-red-950/90 text-red-200'
      : tone === 'info'
        ? 'border-[#232832] bg-[#111419] text-white'
        : 'border-[#10b981]/50 bg-[#052e16] text-[#d1fae5]';

  return (
    <div
      role="status"
      className={\`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg \${toneCls}\`}
    >
      <span>{message}</span>
      <button type="button" onClick={onDismiss} className="opacity-70 hover:opacity-100">
        \u2715
      </button>
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/ui/FeaturesTabs.tsx"),
        content: `'use client';

import { useState } from 'react';

const TABS = [
  {
    id: 'auth',
    label: 'Auth & Magic Links',
    headline: 'Passwordless, email, and OAuth on day one',
    summary: 'Better Auth 4-table Postgres schema with Email/Password, Magic Link sign-in, GitHub & Google OAuth, and protected workspace routes.',
    bullets: [
      'Zero vendor lock-in \u2014 users & sessions live in your Postgres database',
      'Magic Link sends via Resend in prod and logs locally in dev',
      'Pre-wired AccountMenu and Production Readiness Checklist'
    ]
  },
  {
    id: 'billing',
    label: 'Billing & MoR',
    headline: '4 global providers + subscriptions & one-time passes',
    summary: 'Switch between Stripe, Lemon Squeezy, Paddle, or Creem with HMAC-SHA256 verified webhooks, idempotent Postgres sync, and billing portal.',
    bullets: [
      'Both recurring subscriptions and one-time lifetime/credit packs',
      'Replay-safe webhook_events table prevents duplicate grants',
      'Local CLI webhook simulator tests your endpoint before deploy'
    ]
  },
  {
    id: 'ai',
    label: 'AI Credits & Streaming',
    headline: 'Monetize LLM workflows with atomic credit metering',
    summary: 'Ship OpenRouter or OpenAI streaming endpoints backed by atomic SQL credit decrements that prevent race-condition double spends.',
    bullets: [
      '25 free starter credits per user with full transaction ledger',
      'HTTP 402 paywall trigger when a user runs out of credits',
      'Built-in Founder Admin to inspect revenue, leads, and grant credits'
    ]
  },
  {
    id: 'discovery',
    label: 'SEO & AI Discovery',
    headline: 'Built to rank in Google, ChatGPT, Claude, and Perplexity',
    summary: 'Centralized SEO tags, Markdown blog with RSS and per-post OG images, llms.txt, AI crawler rules, and Accept: text/markdown negotiation.',
    bullets: [
      '100/100 deterministic launch audit before every release',
      'Zero-config Markdown blog + RSS 2.0 feed + dynamic PNG OG cards',
      'Compliance-ready Privacy, Terms, and Refund pages for MoR approval'
    ]
  }
] as const;

export function FeaturesTabs() {
  const [activeId, setActiveId] = useState<(typeof TABS)[number]['id']>('auth');
  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];

  return (
    <section className="mx-auto max-w-5xl px-6 py-14">
      <div className="text-center">
        <span className="${t.pill}">Everything Wired</span>
        <h2 className="mt-3 text-2xl font-semibold ${t.heading} sm:text-3xl">
          Inspect the full production stack
        </h2>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveId(tab.id)}
            className={activeId === tab.id ? '${t.toggleOn}' : '${t.toggleOff} border border-transparent'}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="mt-6 ${t.surface}">
        <h3 className="text-xl font-semibold ${t.heading}">{active.headline}</h3>
        <p className="mt-2 text-sm leading-relaxed ${t.muted}">{active.summary}</p>
        <ul className="mt-4 grid gap-2.5 text-sm ${t.muted} sm:grid-cols-3">
          {active.bullets.map((b) => (
            <li key={b} className="${t.card} p-4 text-xs leading-relaxed">
              <span className="mr-1.5 font-bold ${t.accentText}">\u2713</span>
              {b}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
`
      });
      const leadsDbImport = hasDb ? `import crypto from 'node:crypto';
import { getDb, isDbConfigured } from '@/db';
import { leads } from '@/db/schema';
` : "";
      const leadsDbSave = hasDb ? `  if (isDbConfigured()) {
    await getDb()
      .insert(leads)
      .values({ id: \`lead_\${crypto.randomBytes(8).toString('hex')}\`, email, source })
      .onConflictDoNothing({ target: leads.email });
    return NextResponse.json({ ok: true, persisted: true, message: 'Saved! We will be in touch soon.' });
  }
` : "";
      files.push({
        rel: joinPosix2(appRoot, "api/leads/route.ts"),
        content: `import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
${hasDb ? `import { getDb, isDbConfigured } from '@/db';
import { leads } from '@/db/schema';
` : ""}
interface DevLeadStore {
  leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
  orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
  webhookIds: Set<string>;
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; source?: string };
  const email = (body.email ?? '').trim().toLowerCase();
  const source = (body.source ?? 'landing').slice(0, 64);
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
${leadsDbSave}  const g = globalThis as unknown as { __okshipDevData?: DevLeadStore };
  const dev = (g.__okshipDevData ??= { leads: [], orders: [], webhookIds: new Set<string>() });
  if (!dev.leads.some((l) => l.email === email)) {
    dev.leads.unshift({ id: \`lead_\${crypto.randomBytes(6).toString('hex')}\`, email, source, createdAt: new Date().toISOString() });
  }
  return NextResponse.json({
    ok: true,
    persisted: false,
    message: 'Captured in preview ledger (add DATABASE_URL to persist in Postgres).'
  });
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/LandingSections.tsx"),
        content: `'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckoutButton } from '@/components/CheckoutButton';
import { LeadCaptureForm } from '@/components/LeadCaptureForm';

export function HeroPreviewCard() {
  return (
    <div className="mx-auto mt-12 max-w-4xl px-6">
      <div className="${t.surface} overflow-hidden p-0 shadow-2xl">
        <div className="flex items-center justify-between border-b border-current/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]/80" />
            <span className="ml-2 font-mono ${t.subtle}">${domain}/dashboard</span>
          </div>
          <span className="${t.pill}">100/100 Audit Ready</span>
        </div>
        <div className="grid gap-4 p-6 text-left md:grid-cols-3">
          <div className="${t.card} p-4">
            <div className="text-[11px] uppercase tracking-wider ${t.subtle}">AI Credits Ledger</div>
            <div className="mt-1 font-mono text-2xl font-semibold ${t.heading}">525 cr</div>
            <div className="mt-2 text-xs ${t.accentText}">\u2713 Atomic SQL decrement \xB7 +500 via webhook</div>
          </div>
          <div className="${t.card} p-4">
            <div className="text-[11px] uppercase tracking-wider ${t.subtle}">Auth &amp; Sessions</div>
            <div className="mt-1 text-base font-semibold ${t.heading}">Magic Link + OAuth</div>
            <div className="mt-2 text-xs ${t.muted}">Better Auth + Drizzle Postgres + cookieCache</div>
          </div>
          <div className="${t.cardHi} p-4">
            <div className="text-[11px] uppercase tracking-wider ${t.accentText}">AI Discovery</div>
            <div className="mt-1 font-mono text-2xl font-semibold ${t.heading}">25 / 25</div>
            <div className="mt-2 text-xs ${t.muted}">llms.txt \xB7 Markdown \xB7 JSON-LD \xB7 RSS + OG</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SocialProofBar() {
  const badges = ['Next.js 16', 'Drizzle + Neon Postgres', 'Better Auth + Magic Links', '4 Billing Providers', 'AI Credits + Streaming', 'llms.txt Ready'];
  return (
    <section className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs ${t.subtle}">
        <span className="font-medium uppercase tracking-wider">Production stack:</span>
        {badges.map((b) => (
          <span key={b} className="${t.pill}">
            {b}
          </span>
        ))}
      </div>
    </section>
  );
}

export function ProblemSolutionSection() {
  return (
    <section className="mx-auto grid max-w-5xl gap-5 px-6 py-12 md:grid-cols-2">
      <div className="${t.card}">
        <div className="text-xs font-semibold uppercase tracking-wider ${t.subtle}">The Old Way</div>
        <h3 className="mt-2 text-lg font-semibold ${t.heading}">Weeks lost to boilerplate glue</h3>
        <ul className="mt-4 space-y-2.5 text-sm ${t.muted}">
          <li>\u2022 Hand-wiring auth tables, magic links, and OAuth callbacks</li>
          <li>\u2022 Debugging webhook signatures, credit race conditions, and duplicate rows</li>
          <li>\u2022 Shipping without llms.txt, RSS/OG cards, security headers, or refund policies</li>
        </ul>
      </div>
      <div className="${t.cardHi}">
        <div className="text-xs font-semibold uppercase tracking-wider ${t.accentText}">With ${brand}</div>
        <h3 className="mt-2 text-lg font-semibold ${t.heading}">Launch-ready in one afternoon</h3>
        <ul className="mt-4 space-y-2.5 text-sm ${t.muted}">
          <li>\u2022 Canonical Postgres schema + Email, Magic Link &amp; OAuth sign-in</li>
          <li>\u2022 Verified webhooks that auto-grant credits + atomic AI metering + Founder Admin</li>
          <li>\u2022 Audited for SEO, AI crawlers, Markdown negotiation, and MoR review</li>
        </ul>
      </div>
    </section>
  );
}

export function FeaturesGrid() {
  const items = [
    { num: '01', title: 'Auth & Postgres wired', desc: 'Better Auth 4-table schema, passwordless magic links, OAuth, cookieCache, and Drizzle Postgres ready on day one.' },
    { num: '02', title: 'Billing + atomic AI credits', desc: 'Subscriptions, one-time lifetime passes, HMAC-verified webhooks that auto-grant credits, and streaming AI.' },
    { num: '03', title: 'AI-discoverable & compliant', desc: 'Includes Markdown blog, RSS 2.0, dynamic PNG OG cards, llms.txt, JSON-LD, plus Privacy, Terms, and Refund pages.' }
  ];
  return (
    <section className="mx-auto grid max-w-5xl gap-5 px-6 py-14 md:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="${t.card}">
          <div className="font-mono text-xs font-semibold ${t.accentText}">{item.num}</div>
          <h3 className="mt-2 text-base font-semibold ${t.heading}">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed ${t.muted}">{item.desc}</p>
        </div>
      ))}
    </section>
  );
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const priceLabel = annual ? '$15/mo' : '$19/mo';
  const subLabel = annual ? 'Billed $180/year (save 20%)' : 'Billed monthly \xB7 cancel anytime';

  const starterFeatures = [
    '25 free starter AI credits',
    'Email, Magic Link & OAuth login',
    'Streaming AI workspace access',
    'Markdown blog & RSS feed',
    'Community support'
  ];
  const proFeatures = [
    '500 AI credits auto-granted on billing',
    'Priority streaming LLM access',
    'Instant HMAC webhook activation',
    'Self-serve Customer Billing Portal',
    'Email receipt & priority support'
  ];
  const lifetimeFeatures = [
    '2,000 AI credits granted immediately',
    'Pay once \u2014 zero recurring fees',
    'All future Pro features included',
    'Founder Admin & CSV leads export',
    'Direct founder onboarding support'
  ];

  return (
    <section id="pricing" className="mx-auto max-w-5xl px-6 py-16">
      <div className="text-center">
        <span className="${t.pill}">Transparent Pricing</span>
        <h2 className="mt-3 text-3xl font-semibold ${t.heading}">Simple, predictable plans</h2>
        <p className="mt-2 text-sm ${t.muted}">Start free, subscribe monthly/yearly, or pay once for lifetime access.</p>
      </div>
      <div className="mt-6 flex justify-center">
        <div className="${t.toggleWrap}">
          <button type="button" onClick={() => setAnnual(false)} className={annual ? '${t.toggleOff}' : '${t.toggleOn}'}>
            Monthly
          </button>
          <button type="button" onClick={() => setAnnual(true)} className={annual ? '${t.toggleOn}' : '${t.toggleOff}'}>
            Yearly \xB7 Save 20%
          </button>
        </div>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <div className="${t.card} flex flex-col justify-between">
          <div>
            <div className="text-sm font-medium ${t.muted}">Starter</div>
            <div className="mt-2 text-4xl font-semibold tracking-tight ${t.heading}">$0</div>
            <p className="mt-1 text-xs ${t.subtle}">Free forever \xB7 no card required</p>
            <ul className="mt-5 space-y-2.5 text-xs ${t.muted}">
              {starterFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="${t.accentText} font-bold">\u2713</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link href="/login" className="mt-7 inline-block text-center ${t.ghostBtn}">
            Get Started Free
          </Link>
        </div>
        <div className="${t.cardHi} flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold ${t.accentText}">Pro</span>
              <span className="${t.pill}">Most Popular</span>
            </div>
            <div className="mt-2 text-4xl font-semibold tracking-tight ${t.heading}">{priceLabel}</div>
            <p className="mt-1 text-xs ${t.subtle}">{subLabel}</p>
            <ul className="mt-5 space-y-2.5 text-xs ${t.muted}">
              {proFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="${t.accentText} font-bold">\u2713</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <CheckoutButton
            label={annual ? 'Upgrade Yearly ($180/yr)' : 'Upgrade to Pro'}
            mode="subscription"
            className="mt-7 w-full ${t.accentBtn}"
          />
        </div>
        <div className="${t.card} flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold ${t.heading}">Lifetime Pass</span>
              <span className="${t.pill}">One-Time</span>
            </div>
            <div className="mt-2 text-4xl font-semibold tracking-tight ${t.heading}">$149</div>
            <p className="mt-1 text-xs ${t.subtle}">Pay once \xB7 own forever</p>
            <ul className="mt-5 space-y-2.5 text-xs ${t.muted}">
              {lifetimeFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="${t.accentText} font-bold">\u2713</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <CheckoutButton
            label="Buy Lifetime Pass"
            mode="payment"
            className="mt-7 w-full ${t.ghostBtn}"
          />
        </div>
      </div>
      <p className="mt-6 text-center text-xs ${t.subtle}">
        Instant HMAC-verified activation \xB7 Self-serve billing portal \xB7 14-day refund policy
      </p>
    </section>
  );
}

export function TestimonialsSection() {
  const quotes = [
    { initials: 'AR', quote: 'Replaced two weekends of auth and webhook debugging with one clean, inspectable scaffold.', author: 'Alex Rivera', role: 'Indie Maker' },
    { initials: 'MC', quote: 'Our payment processor approved our compliance checklist on the very first review.', author: 'Maya Chen', role: 'Founder, SaaS Studio' },
    { initials: 'JB', quote: 'AI search crawlers actually read our llms.txt and Markdown docs out of the box.', author: 'Jordan Brooks', role: 'Solo Developer' }
  ];
  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <div className="grid gap-5 md:grid-cols-3">
        {quotes.map((q) => (
          <figure key={q.author} className="${t.card} flex flex-col justify-between">
            <blockquote className="text-sm leading-relaxed ${t.heading}">&ldquo;{q.quote}&rdquo;</blockquote>
            <figcaption className="mt-5 flex items-center gap-3 text-xs ${t.subtle}">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/20 font-mono text-[11px] font-semibold ${t.accentText}">
                {q.initials}
              </span>
              <div>
                <div className="font-medium ${t.heading}">{q.author}</div>
                <div>{q.role}</div>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-14 text-center">
      <div className="${t.surface}">
        <h2 className="text-2xl font-semibold ${t.heading}">Ready to launch with ${brand}?</h2>
        <p className="mt-2 text-sm ${t.muted}">Join the early-access list or open your live workspace right now.</p>
        <LeadCaptureForm source="cta" />
      </div>
    </section>
  );
}

export function FaqSection() {
  const faqs = [
    { q: 'Can I cancel anytime?', a: 'Yes \u2014 open the billing portal directly from your dashboard to cancel or change plans in one click.' },
    { q: 'What happens after I upgrade?', a: 'A signed webhook updates your subscription row idempotently in Postgres and automatically grants bonus AI credits.' },
    { q: 'How do AI credits work?', a: 'Every new account starts with 25 free credits. Each generation deducts 1 credit atomically in Postgres and you can top up anytime.' },
    { q: 'How do I get support?', a: 'Email support@${domain} and we respond within 24 hours.' }
  ];
  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h2 className="text-center text-2xl font-semibold ${t.heading}">Frequently Asked Questions</h2>
      <div className="mt-6 space-y-3">
        {faqs.map((f) => (
          <details key={f.q} className="${t.card} p-5 group">
            <summary className="cursor-pointer list-none text-sm font-semibold ${t.heading} flex items-center justify-between">
              <span>{f.q}</span>
              <span className="${t.subtle} transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed ${t.muted}">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "pricing/page.tsx"),
        content: `import Link from 'next/link';
import { PricingSection, FaqSection } from '@/components/LandingSections';

export default function PricingPage() {
  return (
    <div className="${t.page}">
      <header className="${t.header}">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="font-mono text-sm font-semibold">${brand}</Link>
          <div className="flex items-center gap-4 text-xs ${t.muted}">
            <Link href="/dashboard" className="hover:underline">Dashboard</Link>
            <Link href="/login" className="hover:underline">Sign In</Link>
          </div>
        </div>
      </header>
      <PricingSection />
      <FaqSection />
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "page.tsx"),
        protectExisting: true,
        content: `import Link from 'next/link';
import {
  CtaSection,
  FaqSection,
  FeaturesGrid,
  HeroPreviewCard,
  PricingSection,
  ProblemSolutionSection,
  SocialProofBar,
  TestimonialsSection
} from '@/components/LandingSections';
import { FeaturesTabs } from '@/components/ui/FeaturesTabs';

export default function HomePage() {
  return (
    <div className="${t.page} relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] ${isLight ? "bg-[radial-gradient(ellipse_at_top,rgba(5,150,105,0.10),transparent_65%)]" : "bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.16),transparent_65%)]"}"
      />
      <header className="sticky top-0 z-40 ${t.header}">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 font-mono text-sm font-semibold">
            <span className="inline-block h-2 w-2 rounded-full bg-[#10b981]" />
            <span>${brand}</span>
          </Link>
          <div className="flex items-center gap-5 text-xs ${t.muted}">
            <Link href="/pricing" className="hover:underline">Pricing</Link>
            <Link href="/blog" className="hover:underline">Blog</Link>
            <Link href="/dashboard" className="hidden hover:underline sm:inline">Workspace</Link>
            <Link href="/login" className="${t.accentBtn} px-3.5 py-1.5 text-xs">
              Sign In
            </Link>
          </div>
        </div>
      </header>
      <main className="relative">
        <section className="mx-auto max-w-4xl px-6 pb-4 pt-16 text-center sm:pt-24">
          <div className="mb-5 flex justify-center">
            <span className="${t.pill}">Theme: ${theme} \xB7 AI-Discoverable SaaS</span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight ${t.heading} sm:text-6xl">${brand}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed ${t.muted} sm:text-lg">
            Ship faster with an AI-discoverable, compliance-ready SaaS built on Next.js 16, Better Auth, Postgres, atomic AI credits, and signed billing webhooks.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="${t.accentBtn} px-6 py-3">
              Launch Workspace \u2192
            </Link>
            <Link href="/pricing" className="${t.ghostBtn} px-6 py-3">
              View Pricing
            </Link>
          </div>
        </section>
        <HeroPreviewCard />
        <SocialProofBar />
        <ProblemSolutionSection />
        <FeaturesTabs />
        <FeaturesGrid />
        <PricingSection />
        <TestimonialsSection />
        <CtaSection />
        <FaqSection />
      </main>
      <footer className="${t.footer} py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 text-xs ${t.subtle}">
          <span>${brand} \xB7 Built with okship</span>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy" className="hover:underline">Privacy</Link>
            <Link href="/terms" className="hover:underline">Terms</Link>
            <Link href="/refund" className="hover:underline">Refund</Link>
            <Link href="/blog/rss.xml" className="hover:underline">RSS</Link>
            <a href="mailto:support@${domain}" className="hover:underline">support@${domain}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
`
      });
      sitemapAdditions.push("/pricing");
      break;
    }
    case "db": {
      deps["drizzle-orm"] = "^0.45.2";
      deps["@neondatabase/serverless"] = "^1.0.0";
      devDeps["drizzle-kit"] = "^0.31.0";
      scriptsToAdd["db:push"] = "drizzle-kit push";
      scriptsToAdd["db:studio"] = "drizzle-kit studio";
      envEntries["DATABASE_URL"] = "postgresql://user:password@host/dbname?sslmode=require";
      files.push({
        rel: "drizzle.config.ts",
        content: `import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './${joinPosix2(srcPrefix, "db/schema.ts")}',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? ''
  }
});
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "db/schema.ts"),
        protectExisting: true,
        content: `import { boolean, integer, jsonb, numeric, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// Better Auth canonical tables (drizzleAdapter provider: 'pg')
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  role: text('role').default('user').notNull(),
  customerId: text('customer_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const users = user;

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })
});

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

// SaaS Billing & Leads tables
export const subscriptions = pgTable('subscriptions', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  customerEmail: text('customer_email'),
  provider: text('provider').notNull(),
  externalCustomerId: text('external_customer_id'),
  externalSubscriptionId: text('external_subscription_id').unique(),
  priceId: text('price_id'),
  plan: text('plan').notNull().default('free'),
  status: text('status').notNull().default('active'),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').default(false).notNull(),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  customerEmail: text('customer_email'),
  provider: text('provider').notNull(),
  externalId: text('external_id').unique(),
  amountUsd: numeric('amount_usd', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').default('usd').notNull(),
  status: text('status').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const webhookEvents = pgTable('webhook_events', {
  id: text('id').primaryKey(),
  provider: text('provider').notNull(),
  eventType: text('event_type').notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }).defaultNow().notNull()
});

export const leads = pgTable('leads', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  source: text('source').default('landing').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

// AI Credits Ledger tables
export const creditBalances = pgTable('credit_balances', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  balance: integer('balance').notNull().default(25),
  lifetimeGranted: integer('lifetime_granted').notNull().default(25),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const creditTransactions = pgTable('credit_transactions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  delta: integer('delta').notNull(),
  reason: text('reason').notNull(),
  referenceId: text('reference_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "db/index.ts"),
        content: `import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured.');
  return drizzle(neon(url), { schema });
}

export { schema };
`
      });
      if (hasAuth || hasBilling) {
        warnings.push("db was added after auth/billing \u2014 re-run `okship add auth --force` and/or `okship add billing --force` to wire Drizzle persistence.");
      }
      humanActions.push("Create a Neon Postgres database (free tier) and set DATABASE_URL in .env.local.");
      humanActions.push("Run: npx drizzle-kit push");
      break;
    }
    case "auth": {
      deps["better-auth"] = "^1.3.0";
      envEntries["BETTER_AUTH_SECRET"] = "replace-with-32-byte-random-hex";
      envEntries["BETTER_AUTH_URL"] = `https://${domain}`;
      envEntries["GITHUB_CLIENT_ID"] = "";
      envEntries["GITHUB_CLIENT_SECRET"] = "";
      envEntries["GOOGLE_CLIENT_ID"] = "";
      envEntries["GOOGLE_CLIENT_SECRET"] = "";
      const authDbBlock = hasDb ? `import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getDb, isDbConfigured } from '@/db';
import * as schema from '@/db/schema';
` : "";
      const dbOption = hasDb ? `    database: isDbConfigured() ? drizzleAdapter(getDb(), { provider: 'pg', schema }) : undefined,
` : "";
      files.push({
        rel: joinPosix2(srcPrefix, "lib/auth.ts"),
        content: `import crypto from 'node:crypto';
import { betterAuth } from 'better-auth';
import { magicLink } from 'better-auth/plugins';
${authDbBlock}
const fallbackSecret = crypto.createHash('sha256').update(process.cwd() + ':dev-auth').digest('hex');

function resolveBaseUrl(): string {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return \`https://\${process.env.VERCEL_PROJECT_PRODUCTION_URL}\`;
  if (process.env.VERCEL_URL) return \`https://\${process.env.VERCEL_URL}\`;
  return 'http://localhost:3000';
}

function resolveTrustedOrigins(baseURL: string): string[] {
  const candidates = [
    baseURL,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    process.env.VERCEL_URL ? \`https://\${process.env.VERCEL_URL}\` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? \`https://\${process.env.VERCEL_PROJECT_PRODUCTION_URL}\` : '',
    ...(process.env.TRUSTED_ORIGINS ?? '').split(',')
  ]
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(candidates));
}

export function createAuth() {
  const baseURL = resolveBaseUrl();
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET || fallbackSecret,
    baseURL,
    trustedOrigins: resolveTrustedOrigins(baseURL),
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 60 * 60 * 24
      }
    },
${dbOption}    emailAndPassword: { enabled: true },
    plugins: [
      magicLink({
        sendMagicLink: async ({ email, url }) => {
          const apiKey = process.env.RESEND_API_KEY;
          if (!apiKey) {
            console.log('[okship dev magic-link]', email, url);
            return;
          }
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              authorization: \`Bearer \${apiKey}\`,
              'content-type': 'application/json'
            },
            body: JSON.stringify({
              from: process.env.EMAIL_FROM ?? '${brand} <hello@${domain}>',
              to: [email],
              subject: 'Your ${brand} magic sign-in link',
              html: \`<p>Click to sign in to <strong>${brand}</strong>:</p><p><a href="\${url}">\${url}</a></p>\`
            })
          });
          if (!res.ok) {
            console.error('[okship magic-link resend error]', res.status);
          }
        }
      })
    ],
    socialProviders: {
      ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
        ? {
            github: {
              clientId: process.env.GITHUB_CLIENT_ID,
              clientSecret: process.env.GITHUB_CLIENT_SECRET
            }
          }
        : {}),
      ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET
            }
          }
        : {})
    }
  });
}

let _auth: ReturnType<typeof createAuth> | null = null;
export function getAuth() {
  if (!_auth) _auth = createAuth();
  return _auth;
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "api/auth/[...all]/route.ts"),
        content: `import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return toNextJsHandler(getAuth()).GET(req);
}

export async function POST(req: Request) {
  return toNextJsHandler(getAuth()).POST(req);
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/SocialSignInButtons.tsx"),
        content: `'use client';

import { useState } from 'react';

export function SocialSignInButtons({ callbackURL = '/dashboard' }: { callbackURL?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = async (provider: 'github' | 'google') => {
    setBusy(provider);
    setError(null);
    try {
      const res = await fetch('/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider, callbackURL })
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.message ?? data.error ?? \`\${provider} OAuth is not configured yet.\`);
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => start('github')}
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-center text-sm font-medium text-white hover:border-[#10b981] disabled:opacity-60"
      >
        {busy === 'github' ? 'Redirecting\u2026' : 'Continue with GitHub'}
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => start('google')}
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-center text-sm font-medium text-white hover:border-[#10b981] disabled:opacity-60"
      >
        {busy === 'google' ? 'Redirecting\u2026' : 'Continue with Google'}
      </button>
      {error && <p className="text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/AuthForm.tsx"),
        content: `'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SocialSignInButtons } from '@/components/SocialSignInButtons';

export function AuthForm({ callbackURL = '/dashboard' }: { callbackURL?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'magic' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'magic') {
        const res = await fetch('/api/auth/sign-in/magic-link', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), callbackURL })
        });
        const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
        if (!res.ok) {
          setError(data.message ?? data.error ?? 'Could not send magic link.');
          return;
        }
        setNotice('Magic link sent! Check your email inbox (or local server console in dev).');
        return;
      }

      const endpoint = mode === 'signup' ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email';
      const payload =
        mode === 'signup'
          ? { name: name.trim() || email.split('@')[0], email: email.trim(), password, callbackURL }
          : { email: email.trim(), password, callbackURL };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.message ?? data.error ?? 'Authentication failed.');
        return;
      }
      router.push(callbackURL);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 rounded-xl border border-[#232832] bg-[#0b0d10] p-1 text-xs">
        {(
          [
            ['signin', 'Sign In'],
            ['magic', 'Magic Link'],
            ['signup', 'Sign Up']
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
              setNotice(null);
            }}
            className={
              mode === m
                ? 'rounded-lg bg-[#10b981] py-1.5 font-semibold text-[#052e16]'
                : 'rounded-lg py-1.5 text-[#98a1b0] hover:text-white'
            }
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        {mode === 'signup' && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
          />
        )}
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        {mode !== 'magic' && (
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
            className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
          />
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy
            ? 'Please wait\u2026'
            : mode === 'magic'
              ? 'Send Magic Sign-In Link'
              : mode === 'signup'
                ? 'Create Account'
                : 'Sign In with Email'}
        </button>
        {notice && (
          <p className="rounded-lg border border-[#10b981]/30 bg-[#10b981]/10 px-3 py-2 text-xs text-[#6ee7b7]">
            {notice}
          </p>
        )}
        {error && <p className="text-xs text-[#fca5a5]">{error}</p>}
      </form>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#232832]" />
        <span className="mx-3 text-[11px] uppercase tracking-wider text-[#667085]">or</span>
        <div className="flex-grow border-t border-[#232832]" />
      </div>

      <SocialSignInButtons callbackURL={callbackURL} />
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/AccountMenu.tsx"),
        content: `'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function AccountMenu({ email, name }: { email: string; name?: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const initial = (name?.trim() || email)[0]?.toUpperCase() ?? 'U';

  const onSignOut = async () => {
    setBusy(true);
    try {
      await fetch('/api/auth/sign-out', { method: 'POST' });
    } finally {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl border border-[#232832] bg-[#111419] px-3 py-1.5 text-xs text-white hover:border-[#10b981]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#10b981]/20 font-mono text-[11px] font-semibold text-[#6ee7b7]">
          {initial}
        </span>
        <span className="max-w-[160px] truncate text-[#d4d4d8]">{email}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-48 rounded-xl border border-[#232832] bg-[#111419] p-1.5 text-xs shadow-xl">
          <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-[#d4d4d8] hover:bg-[#1a1f29] hover:text-white">
            Workspace
          </Link>
          <Link href="/pricing" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-[#d4d4d8] hover:bg-[#1a1f29] hover:text-white">
            Pricing &amp; Plans
          </Link>
          <Link href="/admin" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-[#d4d4d8] hover:bg-[#1a1f29] hover:text-white">
            Founder Admin
          </Link>
          <div className="my-1 border-t border-[#232832]" />
          <button
            type="button"
            disabled={busy}
            onClick={onSignOut}
            className="w-full rounded-lg px-3 py-2 text-left text-[#fca5a5] hover:bg-[#1a1f29] disabled:opacity-60"
          >
            {busy ? 'Signing out\u2026' : 'Sign Out'}
          </button>
        </div>
      )}
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/DashboardWorkspaceExtras.tsx"),
        content: `'use client';

import { useEffect, useState, type FormEvent } from 'react';

interface CreditTx {
  id: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export function DashboardWorkspaceExtras() {
  const [credits, setCredits] = useState<{ balance: number; transactions: CreditTx[] } | null>(null);
  const [aiInfo, setAiInfo] = useState<{ enabled: boolean; model: string; live: boolean } | null>(null);
  const [buying, setBuying] = useState(false);
  const [creditErr, setCreditErr] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);

  const loadCredits = () => {
    fetch('/api/credits')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { balance?: number; transactions?: CreditTx[] } | null) => {
        if (d && typeof d.balance === 'number') {
          setCredits({ balance: d.balance, transactions: d.transactions ?? [] });
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadCredits();
    fetch('/api/ai/generate')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { enabled?: boolean; model?: string; live?: boolean } | null) => {
        if (d?.enabled) {
          setAiInfo({ enabled: true, model: d.model ?? 'default', live: Boolean(d.live) });
        }
      })
      .catch(() => {});
  }, []);

  const buyCredits = async () => {
    setBuying(true);
    setCreditErr(null);
    try {
      const res = await fetch('/api/credits', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setCreditErr(data.error ?? 'Credit checkout is not configured yet.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setCreditErr((err as Error).message);
    } finally {
      setBuying(false);
    }
  };

  const runAi = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setAiBusy(true);
    setAiErr(null);
    setOutput('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() })
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setAiErr(data.error ?? \`AI error HTTP \${res.status}\`);
        return;
      }
      if (res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          setOutput((prev) => prev + decoder.decode(value, { stream: true }));
        }
      }
      loadCredits();
    } catch (err) {
      setAiErr((err as Error).message);
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <>
      {credits && (
        <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#667085]">AI Credits</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-white">{credits.balance} credits</div>
            </div>
            <button
              type="button"
              disabled={buying}
              onClick={buyCredits}
              className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {buying ? 'Redirecting\u2026' : 'Buy 500 Credits'}
            </button>
          </div>
          {creditErr && <p className="mt-2 text-xs text-[#fca5a5]">{creditErr}</p>}
          {credits.transactions.length > 0 && (
            <div className="mt-4 divide-y divide-[#1d222c] border-t border-[#232832] pt-3 text-xs">
              {credits.transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-2">
                  <span className="font-mono text-[#98a1b0]">{tx.reason}</span>
                  <span className={tx.delta >= 0 ? 'font-mono text-[#6ee7b7]' : 'font-mono text-[#fbbf24]'}>
                    {tx.delta >= 0 ? \`+\${tx.delta}\` : tx.delta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {aiInfo?.enabled && (
        <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">AI Streaming Playground</h2>
            <span className="rounded-full bg-[#232832] px-2.5 py-0.5 font-mono text-[11px] text-[#98a1b0]">
              {aiInfo.live ? aiInfo.model : 'local mock stream'}
            </span>
          </div>
          <form onSubmit={runAi} className="mt-3 space-y-3">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask your AI workflow to draft copy, code, or insights..."
              className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] p-3 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiBusy || !prompt.trim()}
              className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {aiBusy ? 'Streaming\u2026' : credits ? 'Generate (1 credit)' : 'Generate'}
            </button>
          </form>
          {aiErr && <p className="mt-3 text-xs text-[#fca5a5]">{aiErr}</p>}
          {output && (
            <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-[#232832] bg-[#0b0d10] p-4 font-mono text-xs leading-relaxed text-[#d4d4d8]">
              {output}
            </pre>
          )}
        </section>
      )}
    </>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/SignOutButton.tsx"),
        content: `'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onSignOut = async () => {
    setBusy(true);
    try {
      await fetch('/api/auth/sign-out', { method: 'POST' });
    } finally {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={onSignOut}
      className="rounded-lg border border-[#232832] px-3 py-1.5 text-xs text-[#d4d4d8] hover:border-[#10b981] hover:text-white disabled:opacity-60"
    >
      {busy ? 'Signing out\u2026' : 'Sign Out'}
    </button>
  );
}
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "components/DashboardBillingBar.tsx"),
        content: `'use client';

import { useEffect, useState } from 'react';

interface BillingStatus {
  configured: boolean;
  provider?: string;
  entitlement?: {
    hasAccess: boolean;
    plan: string;
    status: string;
    customerId: string | null;
    currentPeriodEnd: string | null;
  };
}

export function DashboardBillingBar() {
  const [state, setState] = useState<BillingStatus | null>(null);
  const [busy, setBusy] = useState<'checkout' | 'portal' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/billing/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setState(d as BillingStatus);
      })
      .catch(() => {});
  }, []);

  if (!state?.configured || !state.entitlement) return null;
  const ent = state.entitlement;

  const launch = async (kind: 'checkout' | 'portal') => {
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(\`/api/billing/\${kind}\`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? \`Unable to open \${kind}.\`);
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#667085]">Subscription</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-base font-semibold capitalize text-white">{ent.plan}</span>
            <span
              className={\`rounded-full px-2 py-0.5 text-xs \${
                ent.hasAccess ? 'bg-[#10b981]/15 text-[#6ee7b7]' : 'bg-[#232832] text-[#98a1b0]'
              }\`}
            >
              {ent.hasAccess ? ent.status : 'free'}
            </span>
          </div>
          {ent.currentPeriodEnd && (
            <p className="mt-1 text-xs text-[#667085]">
              Renews / ends {new Date(ent.currentPeriodEnd).toLocaleDateString()}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {ent.customerId ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => launch('portal')}
              className="rounded-xl border border-[#232832] px-4 py-2 text-xs font-medium text-white hover:border-[#10b981] disabled:opacity-60"
            >
              {busy === 'portal' ? 'Opening\u2026' : 'Manage Billing'}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => launch('checkout')}
              className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {busy === 'checkout' ? 'Redirecting\u2026' : 'Upgrade to Pro'}
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-3 text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "login/page.tsx"),
        content: `import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';

export default async function LoginPage(props: { searchParams?: Promise<{ next?: string }> }) {
  const sp = (await props.searchParams) ?? {};
  const nextPath = sp.next && sp.next.startsWith('/') ? sp.next : '/dashboard';
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
        <h1 className="text-xl font-semibold text-white">Sign in to ${brand}</h1>
        <p className="mt-1 mb-6 text-sm text-[#98a1b0]">
          Use email &amp; password or configure GitHub/Google OAuth in <code className="font-mono text-white">.env.local</code>.
        </p>
        <AuthForm callbackURL={nextPath} />
        <Link href="/" className="mt-6 block text-center text-xs text-[#667085] hover:text-white">
          \u2190 Back home
        </Link>
      </div>
    </main>
  );
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "dashboard/page.tsx"),
        content: `import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/lib/auth';
import { AccountMenu } from '@/components/AccountMenu';
import { DashboardBillingBar } from '@/components/DashboardBillingBar';
import { DashboardWorkspaceExtras } from '@/components/DashboardWorkspaceExtras';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/login');

  const checklist = [
    {
      label: 'Database (DATABASE_URL)',
      ready: Boolean(process.env.DATABASE_URL),
      hint: 'Run okship db setup --json or set DATABASE_URL in .env.local'
    },
    {
      label: 'Auth Secret (BETTER_AUTH_SECRET)',
      ready: Boolean(process.env.BETTER_AUTH_SECRET),
      hint: 'Auto-generated in .env.local by okship add auth'
    },
    {
      label: 'Billing Key (Stripe / Lemon Squeezy / Paddle / Creem)',
      ready: Boolean(
        process.env.STRIPE_SECRET_KEY ||
          process.env.LEMONSQUEEZY_API_KEY ||
          process.env.PADDLE_API_KEY ||
          process.env.CREEM_API_KEY
      ),
      hint: 'Run okship billing setup --json to configure Stripe automatically'
    },
    {
      label: 'Email (RESEND_API_KEY)',
      ready: Boolean(process.env.RESEND_API_KEY),
      hint: 'Set RESEND_API_KEY in .env.local for magic links, welcome & receipt emails'
    },
    {
      label: 'AI Provider (OPENROUTER_API_KEY / OPENAI_API_KEY)',
      ready: Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY),
      hint: 'Optional \u2014 local dev mock streaming works until you add a live key'
    }
  ];

  const readyCount = checklist.filter((c) => c.ready).length;

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232832] pb-5">
        <div>
          <Link href="/" className="font-mono text-xs text-[#667085] hover:text-white">${brand}</Link>
          <h1 className="mt-1 text-2xl font-semibold text-white">Workspace</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/pricing" className="text-xs text-[#98a1b0] hover:text-white">Pricing</Link>
          <Link href="/admin" className="text-xs text-[#98a1b0] hover:text-white">Admin</Link>
          <AccountMenu email={session.user.email} name={session.user.name} />
        </div>
      </header>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#667085]">Signed In</div>
          <div className="mt-1 truncate text-sm font-semibold text-white">{session.user.name || session.user.email}</div>
          <div className="mt-1 truncate font-mono text-[11px] text-[#6ee7b7]">{session.user.email}</div>
        </div>
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#667085]">Launch Readiness</div>
          <div className="mt-1 font-mono text-lg font-semibold text-white">{readyCount} / {checklist.length} ready</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#232832]">
            <div
              className="h-full rounded-full bg-[#10b981]"
              style={{ width: \`\${Math.round((readyCount / checklist.length) * 100)}%\` }}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#667085]">Quick Links</div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Link href="/pricing" className="rounded-lg border border-[#232832] px-2.5 py-1 text-[#d4d4d8] hover:border-[#10b981]">
              Upgrade
            </Link>
            <Link href="/blog" className="rounded-lg border border-[#232832] px-2.5 py-1 text-[#d4d4d8] hover:border-[#10b981]">
              Blog
            </Link>
            <Link href="/admin" className="rounded-lg border border-[#232832] px-2.5 py-1 text-[#d4d4d8] hover:border-[#10b981]">
              Admin
            </Link>
          </div>
        </div>
      </section>

      <DashboardBillingBar />
      <DashboardWorkspaceExtras />

      <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
        <h2 className="text-sm font-semibold text-white">Production Readiness Checklist</h2>
        <p className="mt-1 text-xs text-[#667085]">Shows env var presence only (values are never exposed).</p>
        <div className="mt-4 space-y-2.5">
          {checklist.map((item) => (
            <div key={item.label} className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-3">
              <div>
                <div className="text-sm font-medium text-white">
                  <span className={item.ready ? 'mr-2 text-[#10b981]' : 'mr-2 text-[#f59e0b]'}>
                    {item.ready ? '\u2713' : '\u25CF'}
                  </span>
                  {item.label}
                </div>
                {!item.ready && <div className="mt-0.5 pl-5 text-xs text-[#667085]">{item.hint}</div>}
              </div>
              <span
                className={\`rounded-full px-2.5 py-0.5 font-mono text-[11px] \${
                  item.ready ? 'bg-[#10b981]/15 text-[#6ee7b7]' : 'bg-[#232832] text-[#98a1b0]'
                }\`}
              >
                {item.ready ? 'configured' : 'missing'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
`
      });
      if (!hasDb) {
        warnings.push("db module not detected \u2014 run `okship add db --json` first to persist users and sessions in Postgres.");
      }
      envLocalDefaults["BETTER_AUTH_SECRET"] = crypto3.randomBytes(32).toString("hex");
      envLocalDefaults["BETTER_AUTH_URL"] = "http://localhost:3000";
      humanActions.push(`Set OAuth callback URLs to https://${domain}/api/auth/callback/github and /google.`);
      humanActions.push("BETTER_AUTH_SECRET and BETTER_AUTH_URL were auto-initialized in .env.local (set production values in Vercel).");
      break;
    }
    case "billing": {
      provider = (opts?.provider ?? "stripe").toLowerCase();
      if (!["stripe", "lemonsqueezy", "paddle", "creem"].includes(provider)) {
        throw new Error(`Unsupported billing provider "${provider}". Use stripe, lemonsqueezy, paddle, or creem.`);
      }
      if (provider === "stripe") {
        deps["stripe"] = "^18.0.0";
        envEntries["STRIPE_SECRET_KEY"] = "";
        envEntries["STRIPE_WEBHOOK_SECRET"] = "";
        envEntries["STRIPE_PRICE_ID"] = "";
      } else if (provider === "lemonsqueezy") {
        envEntries["LEMONSQUEEZY_API_KEY"] = "";
        envEntries["LEMONSQUEEZY_STORE_ID"] = "";
        envEntries["LEMONSQUEEZY_VARIANT_ID"] = "";
        envEntries["LEMONSQUEEZY_WEBHOOK_SECRET"] = "";
      } else if (provider === "paddle") {
        envEntries["PADDLE_API_KEY"] = "";
        envEntries["PADDLE_WEBHOOK_SECRET"] = "";
        envEntries["PADDLE_PRICE_ID"] = "";
      } else {
        envEntries["CREEM_API_KEY"] = "";
        envEntries["CREEM_WEBHOOK_SECRET"] = "";
        envEntries["CREEM_PRODUCT_ID"] = "";
      }
      files.push({
        rel: joinPosix2(srcPrefix, "lib/billing.ts"),
        content: `import crypto from 'node:crypto';

export type BillingProvider = 'stripe' | 'lemonsqueezy' | 'paddle' | 'creem';

export const ACTIVE_BILLING_PROVIDER: BillingProvider = '${provider}';

export interface CheckoutInput {
  priceId?: string;
  mode?: 'subscription' | 'payment';
  userId?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface NormalizedBillingEvent {
  eventId: string;
  eventType: string;
  provider: BillingProvider;
  kind: 'subscription_upsert' | 'subscription_cancel' | 'order_paid' | 'ignored';
  userId?: string;
  customerEmail?: string;
  customerId?: string;
  subscriptionId?: string;
  priceId?: string;
  plan?: string;
  status?: string;
  amountUsd?: string;
  currency?: string;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  externalOrderId?: string;
  raw?: Record<string, unknown>;
}

export async function createCheckoutUrl(input: CheckoutInput): Promise<{ url: string; provider: BillingProvider }> {
  if (ACTIVE_BILLING_PROVIDER === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
    const priceId = input.priceId ?? process.env.STRIPE_PRICE_ID ?? '';
    if (!priceId) throw new Error('STRIPE_PRICE_ID is not configured.');
    const mode = input.mode ?? 'subscription';
    const body = new URLSearchParams({
      mode,
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      success_url: input.successUrl,
      cancel_url: input.cancelUrl
    });
    if (input.customerEmail) body.set('customer_email', input.customerEmail);
    if (input.userId) {
      body.set('client_reference_id', input.userId);
      body.set('metadata[userId]', input.userId);
      if (mode === 'subscription') {
        body.set('subscription_data[metadata][userId]', input.userId);
      }
    }
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(\`Stripe checkout failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { url?: string };
    if (!data.url) throw new Error('Stripe response missing checkout URL.');
    return { url: data.url, provider: 'stripe' };
  }

  if (ACTIVE_BILLING_PROVIDER === 'lemonsqueezy') {
    const key = process.env.LEMONSQUEEZY_API_KEY;
    if (!key) throw new Error('LEMONSQUEEZY_API_KEY is not configured.');
    const storeId = process.env.LEMONSQUEEZY_STORE_ID ?? '';
    if (!storeId) throw new Error('LEMONSQUEEZY_STORE_ID is not configured.');
    const variantId = input.priceId ?? process.env.LEMONSQUEEZY_VARIANT_ID ?? '';
    if (!variantId) throw new Error('LEMONSQUEEZY_VARIANT_ID is not configured.');
    const res = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
      method: 'POST',
      headers: {
        authorization: \`Bearer \${key}\`,
        accept: 'application/vnd.api+json',
        'content-type': 'application/vnd.api+json'
      },
      body: JSON.stringify({
        data: {
          type: 'checkouts',
          attributes: {
            product_options: { redirect_url: input.successUrl },
            checkout_data: {
              ...(input.customerEmail ? { email: input.customerEmail } : {}),
              ...(input.userId ? { custom: { user_id: input.userId, mode: input.mode ?? 'subscription' } } : {})
            }
          },
          relationships: {
            store: { data: { type: 'stores', id: String(storeId) } },
            variant: { data: { type: 'variants', id: String(variantId) } }
          }
        }
      })
    });
    if (!res.ok) throw new Error(\`Lemon Squeezy checkout failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { data?: { attributes?: { url?: string } } };
    const url = data.data?.attributes?.url;
    if (!url) throw new Error('Lemon Squeezy response missing checkout URL.');
    return { url, provider: 'lemonsqueezy' };
  }

  if (ACTIVE_BILLING_PROVIDER === 'paddle') {
    const key = process.env.PADDLE_API_KEY;
    if (!key) throw new Error('PADDLE_API_KEY is not configured.');
    const priceId = input.priceId ?? process.env.PADDLE_PRICE_ID ?? '';
    if (!priceId) throw new Error('PADDLE_PRICE_ID is not configured.');
    const base = key.startsWith('pdl_sdbx_') ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
    const res = await fetch(\`\${base}/transactions\`, {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/json' },
      body: JSON.stringify({
        items: [{ price_id: priceId, quantity: 1 }],
        custom_data: input.userId ? { userId: input.userId } : undefined,
        checkout: { url: input.successUrl }
      })
    });
    if (!res.ok) throw new Error(\`Paddle transaction failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { data?: { checkout?: { url?: string } } };
    if (!data.data?.checkout?.url) throw new Error('Paddle response missing checkout URL.');
    return { url: data.data.checkout.url, provider: 'paddle' };
  }

  const key = process.env.CREEM_API_KEY;
  if (!key) throw new Error('CREEM_API_KEY is not configured.');
  const productId = input.priceId ?? process.env.CREEM_PRODUCT_ID ?? '';
  if (!productId) throw new Error('CREEM_PRODUCT_ID is not configured.');
  const res = await fetch('https://api.creem.io/v1/checkouts', {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      product_id: productId,
      success_url: input.successUrl,
      metadata: input.userId ? { userId: input.userId } : undefined,
      customer: input.customerEmail ? { email: input.customerEmail } : undefined
    })
  });
  if (!res.ok) throw new Error(\`Creem checkout failed: HTTP \${res.status}\`);
  const data = (await res.json()) as { checkout_url?: string };
  if (!data.checkout_url) throw new Error('Creem response missing checkout_url.');
  return { url: data.checkout_url, provider: 'creem' };
}

export async function createBillingPortalUrl(opts: {
  customerId: string;
  returnUrl: string;
  provider?: BillingProvider;
}): Promise<{ url: string; provider: BillingProvider }> {
  const active = opts.provider ?? ACTIVE_BILLING_PROVIDER;
  if (active === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
    const body = new URLSearchParams({
      customer: opts.customerId,
      return_url: opts.returnUrl
    });
    const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(\`Stripe billing portal failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { url?: string };
    if (!data.url) throw new Error('Stripe portal response missing URL.');
    return { url: data.url, provider: 'stripe' };
  }

  if (active === 'lemonsqueezy') {
    const key = process.env.LEMONSQUEEZY_API_KEY;
    if (!key) throw new Error('LEMONSQUEEZY_API_KEY is not configured.');
    const res = await fetch(
      \`https://api.lemonsqueezy.com/v1/customers/\${encodeURIComponent(opts.customerId)}\`,
      {
        method: 'GET',
        headers: {
          authorization: \`Bearer \${key}\`,
          accept: 'application/vnd.api+json'
        }
      }
    );
    if (!res.ok) throw new Error(\`Lemon Squeezy portal lookup failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { data?: { attributes?: { urls?: { customer_portal?: string } } } };
    const url = data.data?.attributes?.urls?.customer_portal;
    if (!url) throw new Error('Lemon Squeezy portal response missing customer_portal URL.');
    return { url, provider: 'lemonsqueezy' };
  }

  if (active === 'paddle') {
    const key = process.env.PADDLE_API_KEY;
    if (!key) throw new Error('PADDLE_API_KEY is not configured.');
    const base = key.startsWith('pdl_sdbx_') ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
    const res = await fetch(\`\${base}/customers/\${encodeURIComponent(opts.customerId)}/portal-sessions\`, {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/json' },
      body: JSON.stringify({})
    });
    if (!res.ok) throw new Error(\`Paddle portal failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { data?: { urls?: { general?: { overview?: string } } } };
    const url = data.data?.urls?.general?.overview;
    if (!url) throw new Error('Paddle portal response missing URL.');
    return { url, provider: 'paddle' };
  }

  const key = process.env.CREEM_API_KEY;
  if (!key) throw new Error('CREEM_API_KEY is not configured.');
  const res = await fetch('https://api.creem.io/v1/customers/billing', {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ customer_id: opts.customerId })
  });
  if (!res.ok) throw new Error(\`Creem portal failed: HTTP \${res.status}\`);
  const data = (await res.json()) as { customer_portal_link?: string };
  if (!data.customer_portal_link) throw new Error('Creem portal response missing URL.');
  return { url: data.customer_portal_link, provider: 'creem' };
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export function verifyWebhookSignature(opts: {
  rawBody: string;
  headers: Headers;
  provider?: BillingProvider;
}): { valid: boolean; reason?: string } {
  const active = opts.provider ?? ACTIVE_BILLING_PROVIDER;
  const nowSec = Math.floor(Date.now() / 1000);

  if (active === 'stripe') {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'STRIPE_WEBHOOK_SECRET not configured' };
    const header = opts.headers.get('stripe-signature') ?? '';
    const parts = Object.fromEntries(header.split(',').map((p) => p.split('=').map((s) => s.trim())));
    if (!parts.t || !parts.v1) return { valid: false, reason: 'Malformed stripe-signature header' };
    if (Math.abs(nowSec - Number(parts.t)) > 300) return { valid: false, reason: 'Stale webhook timestamp' };
    const expected = crypto.createHmac('sha256', secret).update(\`\${parts.t}.\${opts.rawBody}\`).digest('hex');
    return safeEqualHex(parts.v1, expected) ? { valid: true } : { valid: false, reason: 'Invalid Stripe signature' };
  }

  if (active === 'lemonsqueezy') {
    const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'LEMONSQUEEZY_WEBHOOK_SECRET not configured' };
    const sig = opts.headers.get('x-signature') ?? '';
    if (!sig) return { valid: false, reason: 'Missing x-signature header' };
    const expected = crypto.createHmac('sha256', secret).update(opts.rawBody).digest('hex');
    return safeEqualHex(sig, expected) ? { valid: true } : { valid: false, reason: 'Invalid Lemon Squeezy signature' };
  }

  if (active === 'paddle') {
    const secret = process.env.PADDLE_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'PADDLE_WEBHOOK_SECRET not configured' };
    const header = opts.headers.get('paddle-signature') ?? '';
    const parts = Object.fromEntries(header.split(';').map((p) => p.split('=').map((s) => s.trim())));
    if (!parts.ts || !parts.h1) return { valid: false, reason: 'Malformed paddle-signature header' };
    if (Math.abs(nowSec - Number(parts.ts)) > 300) return { valid: false, reason: 'Stale webhook timestamp' };
    const expected = crypto.createHmac('sha256', secret).update(\`\${parts.ts}:\${opts.rawBody}\`).digest('hex');
    return safeEqualHex(parts.h1, expected) ? { valid: true } : { valid: false, reason: 'Invalid Paddle signature' };
  }

  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (!secret) return { valid: false, reason: 'CREEM_WEBHOOK_SECRET not configured' };
  const sig = opts.headers.get('creem-signature') ?? '';
  if (!sig) return { valid: false, reason: 'Missing creem-signature header' };
  const expected = crypto.createHmac('sha256', secret).update(opts.rawBody).digest('hex');
  return safeEqualHex(sig, expected) ? { valid: true } : { valid: false, reason: 'Invalid Creem signature' };
}

export function normalizeWebhookEvent(
  provider: BillingProvider,
  payload: Record<string, unknown>
): NormalizedBillingEvent {
  const metaTop = (payload.meta as Record<string, unknown> | undefined) ?? {};
  const eventId = String(payload.id ?? payload.event_id ?? metaTop.webhook_id ?? crypto.randomUUID());
  const eventType = String(payload.type ?? payload.event_type ?? payload.eventType ?? metaTop.event_name ?? 'unknown');

  if (provider === 'stripe') {
    const obj = ((payload.data as { object?: Record<string, unknown> } | undefined)?.object ?? {}) as Record<string, unknown>;
    const meta = (obj.metadata as Record<string, unknown> | undefined) ?? {};
    const userId = (obj.client_reference_id as string | undefined) ?? (meta.userId as string | undefined);
    const customerEmail =
      (obj.customer_email as string | undefined) ??
      ((obj.customer_details as { email?: string } | undefined)?.email);
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;

    if (eventType === 'checkout.session.completed') {
      const subId = typeof obj.subscription === 'string' ? obj.subscription : undefined;
      const amountTotal = typeof obj.amount_total === 'number' ? (obj.amount_total / 100).toFixed(2) : undefined;
      return {
        eventId,
        eventType,
        provider,
        kind: subId ? 'subscription_upsert' : 'order_paid',
        userId,
        customerEmail,
        customerId,
        subscriptionId: subId,
        plan: 'pro',
        status: 'active',
        amountUsd: amountTotal ?? '0.00',
        currency: String(obj.currency ?? 'usd'),
        externalOrderId: String(obj.id ?? eventId),
        raw: obj
      };
    }

    if (eventType === 'customer.subscription.created' || eventType === 'customer.subscription.updated') {
      const periodEndSec = typeof obj.current_period_end === 'number' ? obj.current_period_end : undefined;
      const items = (obj.items as { data?: Array<{ price?: { id?: string } }> } | undefined)?.data ?? [];
      const status = String(obj.status ?? 'active');
      return {
        eventId,
        eventType,
        provider,
        kind: status === 'canceled' ? 'subscription_cancel' : 'subscription_upsert',
        userId,
        customerId,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        priceId: items[0]?.price?.id,
        plan: status === 'canceled' ? 'free' : 'pro',
        status,
        cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end),
        currentPeriodEnd: periodEndSec ? new Date(periodEndSec * 1000) : null,
        raw: obj
      };
    }

    if (eventType === 'customer.subscription.deleted') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        userId,
        customerId,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'free',
        status: 'canceled',
        raw: obj
      };
    }

    if (eventType === 'invoice.paid') {
      const amountPaid = typeof obj.amount_paid === 'number' ? (obj.amount_paid / 100).toFixed(2) : '0.00';
      return {
        eventId,
        eventType,
        provider,
        kind: 'order_paid',
        customerEmail: typeof obj.customer_email === 'string' ? obj.customer_email : undefined,
        customerId,
        subscriptionId: typeof obj.subscription === 'string' ? obj.subscription : undefined,
        amountUsd: amountPaid,
        currency: String(obj.currency ?? 'usd'),
        status: 'paid',
        externalOrderId: String(obj.id ?? eventId),
        raw: obj
      };
    }
  }

  if (provider === 'lemonsqueezy') {
    const data = (payload.data as Record<string, unknown> | undefined) ?? {};
    const attrs = (data.attributes as Record<string, unknown> | undefined) ?? {};
    const custom = (metaTop.custom_data as Record<string, unknown> | undefined) ?? {};
    const userId =
      typeof custom.user_id === 'string'
        ? custom.user_id
        : typeof custom.userId === 'string'
          ? custom.userId
          : undefined;
    const customerEmail = typeof attrs.user_email === 'string' ? attrs.user_email : undefined;
    const customerId = attrs.customer_id != null ? String(attrs.customer_id) : undefined;
    const recId = data.id != null ? String(data.id) : undefined;
    const rawStatus = String(attrs.status ?? 'active');
    const renewsAt = typeof attrs.renews_at === 'string' ? new Date(attrs.renews_at) : null;

    if (
      eventType === 'subscription_created' ||
      eventType === 'subscription_updated' ||
      eventType === 'subscription_resumed'
    ) {
      const cancelled = rawStatus === 'cancelled' || rawStatus === 'expired';
      return {
        eventId,
        eventType,
        provider,
        kind: cancelled ? 'subscription_cancel' : 'subscription_upsert',
        userId,
        customerEmail,
        customerId,
        subscriptionId: recId,
        priceId: attrs.variant_id != null ? String(attrs.variant_id) : undefined,
        plan: cancelled ? 'free' : 'pro',
        status: cancelled ? 'canceled' : rawStatus,
        currentPeriodEnd: renewsAt,
        raw: attrs
      };
    }

    if (eventType === 'subscription_cancelled' || eventType === 'subscription_expired') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        userId,
        customerEmail,
        customerId,
        subscriptionId: recId,
        plan: 'free',
        status: 'canceled',
        raw: attrs
      };
    }

    if (eventType === 'order_created') {
      const totalCents = typeof attrs.total === 'number' ? attrs.total : 0;
      return {
        eventId,
        eventType,
        provider,
        kind: 'order_paid',
        userId,
        customerEmail,
        customerId,
        amountUsd: (totalCents / 100).toFixed(2),
        currency: String(attrs.currency ?? 'usd').toLowerCase(),
        status: 'paid',
        externalOrderId: recId ?? eventId,
        raw: attrs
      };
    }
  }

  if (provider === 'paddle') {
    const data = (payload.data as Record<string, unknown> | undefined) ?? {};
    const custom = (data.custom_data as Record<string, unknown> | undefined) ?? {};
    const subId = typeof data.id === 'string' && eventType.startsWith('subscription.') ? data.id : undefined;
    if (eventType === 'subscription.activated' || eventType === 'subscription.updated') {
      return {
        eventId,
        eventType,
        provider,
        kind: data.status === 'canceled' ? 'subscription_cancel' : 'subscription_upsert',
        userId: typeof custom.userId === 'string' ? custom.userId : undefined,
        customerId: typeof data.customer_id === 'string' ? data.customer_id : undefined,
        subscriptionId: subId,
        plan: data.status === 'canceled' ? 'free' : 'pro',
        status: String(data.status ?? 'active'),
        raw: data
      };
    }
    if (eventType === 'subscription.canceled') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        customerId: typeof data.customer_id === 'string' ? data.customer_id : undefined,
        subscriptionId: subId,
        plan: 'free',
        status: 'canceled',
        raw: data
      };
    }
  }

  if (provider === 'creem') {
    const obj = (payload.object as Record<string, unknown> | undefined) ?? {};
    const meta = (obj.metadata as Record<string, unknown> | undefined) ?? {};
    const customer = (obj.customer as { id?: string; email?: string } | undefined) ?? {};
    if (eventType === 'checkout.completed' || eventType === 'subscription.active') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_upsert',
        userId: typeof meta.userId === 'string' ? meta.userId : undefined,
        customerId: customer.id,
        customerEmail: customer.email,
        subscriptionId: typeof obj.subscription === 'string' ? obj.subscription : typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'pro',
        status: 'active',
        raw: obj
      };
    }
    if (eventType === 'subscription.canceled' || eventType === 'subscription.expired') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        customerId: customer.id,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'free',
        status: 'canceled',
        raw: obj
      };
    }
  }

  return { eventId, eventType, provider, kind: 'ignored' };
}
`
      });
      const entDbCode = hasDb ? `import crypto from 'node:crypto';
import { desc, eq, or, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { creditBalances, creditTransactions, orders, subscriptions, user, webhookEvents } from '@/db/schema';
import type { NormalizedBillingEvent } from '@/lib/billing';

export interface UserEntitlement {
  hasAccess: boolean;
  plan: string;
  status: string;
  customerId: string | null;
  currentPeriodEnd: string | null;
}

interface DevStore {
  leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
  orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
  webhookIds: Set<string>;
}

interface DevCreditsStore {
  balances: Map<string, number>;
  tx: Map<string, Array<{ id: string; delta: number; reason: string; referenceId: string | null; createdAt: string }>>;
}

function creditsForEvent(event: NormalizedBillingEvent): number {
  if (event.kind !== 'order_paid' && event.kind !== 'subscription_upsert') return 0;
  const amount = Number(event.amountUsd ?? 0);
  return amount >= 100 ? 2000 : 500;
}

export async function getUserEntitlement(opts: {
  userId?: string | null;
  email?: string | null;
}): Promise<UserEntitlement> {
  if (!isDbConfigured() || (!opts.userId && !opts.email)) {
    return { hasAccess: false, plan: 'free', status: 'free', customerId: null, currentPeriodEnd: null };
  }
  const db = getDb();
  const conds = [
    opts.userId ? eq(subscriptions.userId, opts.userId) : undefined,
    opts.email ? eq(subscriptions.customerEmail, opts.email.toLowerCase()) : undefined
  ].filter(Boolean) as Array<ReturnType<typeof eq>>;

  const rows = await db
    .select()
    .from(subscriptions)
    .where(conds.length === 2 ? or(conds[0]!, conds[1]!) : conds[0]!)
    .orderBy(desc(subscriptions.updatedAt))
    .limit(1);

  const sub = rows[0];
  if (!sub) {
    let customerId: string | null = null;
    if (opts.userId) {
      const u = await db.select({ customerId: user.customerId }).from(user).where(eq(user.id, opts.userId)).limit(1);
      customerId = u[0]?.customerId ?? null;
    }
    return { hasAccess: false, plan: 'free', status: 'free', customerId, currentPeriodEnd: null };
  }

  const active = sub.status === 'active' || sub.status === 'trialing';
  return {
    hasAccess: active,
    plan: active ? sub.plan : 'free',
    status: sub.status,
    customerId: sub.externalCustomerId ?? null,
    currentPeriodEnd: sub.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null
  };
}

export async function syncBillingEventToDb(
  event: NormalizedBillingEvent
): Promise<{ persisted: boolean; duplicate: boolean; creditsGranted: number }> {
  if (event.kind === 'ignored') {
    return { persisted: false, duplicate: false, creditsGranted: 0 };
  }

  // Zero-DB dev/preview ledger so webhooks, idempotency, credits & admin orders work even before DATABASE_URL is set
  if (!isDbConfigured()) {
    const g = globalThis as unknown as { __okshipDevData?: DevStore; __okshipCreditsStore?: DevCreditsStore };
    const dev = (g.__okshipDevData ??= { leads: [], orders: [], webhookIds: new Set<string>() });
    const whKey = \`\${event.provider}:\${event.eventId}\`;
    if (dev.webhookIds.has(whKey)) {
      return { persisted: false, duplicate: true, creditsGranted: 0 };
    }
    dev.webhookIds.add(whKey);
    if (event.kind === 'order_paid' || event.kind === 'subscription_upsert') {
      dev.orders.unshift({
        id: \`ord_\${crypto.randomBytes(6).toString('hex')}\`,
        customerEmail: event.customerEmail ?? null,
        provider: event.provider,
        amountUsd: event.amountUsd ?? '19.00',
        status: event.status ?? 'paid',
        createdAt: new Date().toISOString()
      });
    }
    const grant = creditsForEvent(event);
    let creditsGranted = 0;
    if (grant > 0 && event.userId) {
      const cs = (g.__okshipCreditsStore ??= { balances: new Map(), tx: new Map() });
      const cur = cs.balances.get(event.userId) ?? 25;
      cs.balances.set(event.userId, cur + grant);
      const list = cs.tx.get(event.userId) ?? [];
      list.unshift({
        id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
        delta: grant,
        reason: \`\${event.provider}.\${event.kind}\`,
        referenceId: event.eventId,
        createdAt: new Date().toISOString()
      });
      cs.tx.set(event.userId, list.slice(0, 50));
      creditsGranted = grant;
    }
    return { persisted: false, duplicate: false, creditsGranted };
  }

  const db = getDb();

  // Idempotency guard: ignore replayed provider events
  const inserted = await db
    .insert(webhookEvents)
    .values({ id: \`\${event.provider}:\${event.eventId}\`, provider: event.provider, eventType: event.eventType })
    .onConflictDoNothing({ target: webhookEvents.id })
    .returning({ id: webhookEvents.id });
  if (inserted.length === 0) {
    return { persisted: false, duplicate: true, creditsGranted: 0 };
  }

  let resolvedUserId = event.userId ?? null;
  const email = event.customerEmail?.toLowerCase() ?? null;
  if (!resolvedUserId && email) {
    const found = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
    resolvedUserId = found[0]?.id ?? null;
  }
  if (!resolvedUserId && event.customerId) {
    const found = await db.select({ id: user.id }).from(user).where(eq(user.customerId, event.customerId)).limit(1);
    resolvedUserId = found[0]?.id ?? null;
  }
  if (resolvedUserId && event.customerId) {
    await db
      .update(user)
      .set({ customerId: event.customerId, updatedAt: new Date() })
      .where(eq(user.id, resolvedUserId));
  }

  if ((event.kind === 'subscription_upsert' || event.kind === 'subscription_cancel') && event.subscriptionId) {
    await db
      .insert(subscriptions)
      .values({
        id: \`sub_\${crypto.randomBytes(8).toString('hex')}\`,
        userId: resolvedUserId,
        customerEmail: email,
        provider: event.provider,
        externalCustomerId: event.customerId ?? null,
        externalSubscriptionId: event.subscriptionId,
        priceId: event.priceId ?? null,
        plan: event.plan ?? (event.kind === 'subscription_cancel' ? 'free' : 'pro'),
        status: event.status ?? (event.kind === 'subscription_cancel' ? 'canceled' : 'active'),
        cancelAtPeriodEnd: Boolean(event.cancelAtPeriodEnd),
        currentPeriodEnd: event.currentPeriodEnd ?? null,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: subscriptions.externalSubscriptionId,
        set: {
          userId: resolvedUserId,
          customerEmail: email,
          externalCustomerId: event.customerId ?? null,
          priceId: event.priceId ?? null,
          plan: event.plan ?? (event.kind === 'subscription_cancel' ? 'free' : 'pro'),
          status: event.status ?? (event.kind === 'subscription_cancel' ? 'canceled' : 'active'),
          cancelAtPeriodEnd: Boolean(event.cancelAtPeriodEnd),
          currentPeriodEnd: event.currentPeriodEnd ?? null,
          updatedAt: new Date()
        }
      });
  }

  if (event.kind === 'order_paid' || (event.kind === 'subscription_upsert' && event.externalOrderId)) {
    await db
      .insert(orders)
      .values({
        id: \`ord_\${crypto.randomBytes(8).toString('hex')}\`,
        userId: resolvedUserId,
        customerEmail: email,
        provider: event.provider,
        externalId: event.externalOrderId ?? event.eventId,
        amountUsd: event.amountUsd ?? '0.00',
        currency: event.currency ?? 'usd',
        status: event.status ?? 'paid',
        metadata: event.raw ?? {}
      })
      .onConflictDoNothing({ target: orders.externalId });
  }

  // Auto-grant AI credits atomically on paid order or active subscription (replay-safe via webhookEvents guard above)
  let creditsGranted = 0;
  const grant = creditsForEvent(event);
  if (resolvedUserId && grant > 0) {
    await db
      .insert(creditBalances)
      .values({
        userId: resolvedUserId,
        balance: 25 + grant,
        lifetimeGranted: 25 + grant,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: creditBalances.userId,
        set: {
          balance: sql\`\${creditBalances.balance} + \${grant}\`,
          lifetimeGranted: sql\`\${creditBalances.lifetimeGranted} + \${grant}\`,
          updatedAt: new Date()
        }
      });
    await db.insert(creditTransactions).values({
      id: \`crx_\${crypto.randomBytes(8).toString('hex')}\`,
      userId: resolvedUserId,
      delta: grant,
      reason: \`\${event.provider}.\${event.kind}\`,
      referenceId: event.eventId
    });
    creditsGranted = grant;
  }

  return { persisted: true, duplicate: false, creditsGranted };
}
` : `import type { NormalizedBillingEvent } from '@/lib/billing';

export interface UserEntitlement {
  hasAccess: boolean;
  plan: string;
  status: string;
  customerId: string | null;
  currentPeriodEnd: string | null;
}

export async function getUserEntitlement(): Promise<UserEntitlement> {
  return { hasAccess: false, plan: 'free', status: 'free', customerId: null, currentPeriodEnd: null };
}

export async function syncBillingEventToDb(
  _event: NormalizedBillingEvent
): Promise<{ persisted: boolean; duplicate: boolean; creditsGranted: number }> {
  return { persisted: false, duplicate: false, creditsGranted: 0 };
}
`;
      files.push({
        rel: joinPosix2(srcPrefix, "lib/entitlements.ts"),
        content: entDbCode
      });
      const checkoutAuthImport = hasAuth ? `import { getAuth } from '@/lib/auth';
` : "";
      const checkoutSessionBlock = hasAuth ? `    const session = await getAuth().api.getSession({ headers: req.headers });
    if (!session) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    const userId = session.user.id;
    const customerEmail = body.email ?? session.user.email;
` : `    const userId: string | undefined = undefined;
    const customerEmail = body.email;
`;
      files.push({
        rel: joinPosix2(appRoot, "api/billing/checkout/route.ts"),
        content: `import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutUrl } from '@/lib/billing';
${checkoutAuthImport}
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: string; priceId?: string; mode?: 'subscription' | 'payment' };
    const origin = req.nextUrl.origin;
${checkoutSessionBlock}    const result = await createCheckoutUrl({
      userId,
      customerEmail,
      priceId: body.priceId,
      mode: body.mode === 'payment' ? 'payment' : 'subscription',
      successUrl: \`\${origin}/dashboard?billing=success\`,
      cancelUrl: \`\${origin}/pricing?billing=cancelled\`
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
`
      });
      const portalCode = hasAuth ? `import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';
import { createBillingPortalUrl } from '@/lib/billing';
import { getUserEntitlement } from '@/lib/entitlements';

export async function POST(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  const ent = await getUserEntitlement({ userId: session.user.id, email: session.user.email });
  if (!ent.customerId) {
    return NextResponse.json({ error: 'No billing customer found for this account yet.' }, { status: 404 });
  }
  try {
    const res = await createBillingPortalUrl({
      customerId: ent.customerId,
      returnUrl: \`\${req.nextUrl.origin}/dashboard\`
    });
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
` : `import { NextRequest, NextResponse } from 'next/server';
import { createBillingPortalUrl } from '@/lib/billing';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { customerId?: string };
  if (!body.customerId) {
    return NextResponse.json({ error: 'customerId is required (install auth module for automatic lookup).' }, { status: 400 });
  }
  try {
    const res = await createBillingPortalUrl({
      customerId: body.customerId,
      returnUrl: \`\${req.nextUrl.origin}/dashboard\`
    });
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
`;
      files.push({
        rel: joinPosix2(appRoot, "api/billing/portal/route.ts"),
        content: portalCode
      });
      const statusCode = hasAuth ? `import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';
import { ACTIVE_BILLING_PROVIDER } from '@/lib/billing';
import { getUserEntitlement } from '@/lib/entitlements';

export async function GET(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  const entitlement = await getUserEntitlement({ userId: session.user.id, email: session.user.email });
  return NextResponse.json({ configured: true, provider: ACTIVE_BILLING_PROVIDER, entitlement });
}
` : `import { NextResponse } from 'next/server';
import { ACTIVE_BILLING_PROVIDER } from '@/lib/billing';

export async function GET() {
  return NextResponse.json({
    configured: true,
    provider: ACTIVE_BILLING_PROVIDER,
    entitlement: { hasAccess: false, plan: 'free', status: 'free', customerId: null, currentPeriodEnd: null }
  });
}
`;
      files.push({
        rel: joinPosix2(appRoot, "api/billing/status/route.ts"),
        content: statusCode
      });
      files.push({
        rel: joinPosix2(appRoot, "api/webhooks/billing/route.ts"),
        content: `import { NextRequest, NextResponse } from 'next/server';
import { ACTIVE_BILLING_PROVIDER, normalizeWebhookEvent, verifyWebhookSignature } from '@/lib/billing';
import { syncBillingEventToDb } from '@/lib/entitlements';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const check = verifyWebhookSignature({
    rawBody,
    headers: req.headers,
    provider: ACTIVE_BILLING_PROVIDER
  });
  if (!check.valid) {
    const status = check.reason?.includes('not configured') ? 503 : 401;
    return NextResponse.json({ error: check.reason ?? 'Unauthorized' }, { status });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const event = normalizeWebhookEvent(ACTIVE_BILLING_PROVIDER, payload);
  const synced = await syncBillingEventToDb(event);

  return NextResponse.json({
    received: true,
    provider: ACTIVE_BILLING_PROVIDER,
    event_type: event.eventType,
    kind: event.kind,
    persisted: synced.persisted,
    duplicate: synced.duplicate,
    credits_granted: synced.creditsGranted
  });
}
`
      });
      if (!hasDb) {
        warnings.push("db module not detected \u2014 run `okship add db --json` then `okship add billing --force` so webhooks persist subscriptions & orders to Postgres.");
      }
      humanActions.push(`Complete ${provider} merchant onboarding/KYC and add API + webhook keys in .env.local / Vercel.`);
      humanActions.push(`Register webhook URL: https://${domain}/api/webhooks/billing`);
      break;
    }
    case "email": {
      deps["resend"] = "^4.5.0";
      envEntries["RESEND_API_KEY"] = "";
      envEntries["EMAIL_FROM"] = `${brand} <hello@${domain}>`;
      files.push({
        rel: joinPosix2(srcPrefix, "lib/email.ts"),
        content: `export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ id: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured.');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: \`Bearer \${apiKey}\`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? '${brand} <hello@${domain}>',
      to: [opts.to],
      subject: opts.subject,
      html: opts.html
    })
  });
  if (!res.ok) throw new Error(\`Resend failed: HTTP \${res.status}\`);
  return (await res.json()) as { id: string };
}

export async function sendWelcomeEmail(opts: { to: string; name?: string }) {
  const greeting = opts.name ? \`Hi \${opts.name},\` : 'Welcome,';
  return sendEmail({
    to: opts.to,
    subject: 'Welcome to ${brand}',
    html: \`<p>\${greeting}</p><p>Thanks for joining <strong>${brand}</strong>. Open your <a href="https://${domain}/dashboard">dashboard</a> anytime to get started.</p>\`
  });
}

export async function sendPaymentReceiptEmail(opts: { to: string; plan: string; amountUsd: string }) {
  return sendEmail({
    to: opts.to,
    subject: 'Your ${brand} receipt',
    html: \`<p>Thanks for upgrading to <strong>\${opts.plan}</strong> ($\${opts.amountUsd} USD).</p><p>You can manage or cancel your subscription anytime from your <a href="https://${domain}/dashboard">dashboard</a>.</p>\`
  });
}

export async function sendMagicLinkEmail(opts: { to: string; url: string }) {
  return sendEmail({
    to: opts.to,
    subject: 'Your ${brand} sign-in link',
    html: \`<p>Click the link below to sign in to <strong>${brand}</strong>:</p><p><a href="\${opts.url}">Sign in to ${brand}</a></p><p>If you did not request this email, you can safely ignore it.</p>\`
  });
}
`
      });
      humanActions.push(`Verify sending domain ${domain} in Resend and set RESEND_API_KEY.`);
      break;
    }
    case "blog": {
      const slug = `introducing-${state?.project ?? "app"}`;
      const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      files.push({
        rel: `content/posts/${slug}.md`,
        content: `---
title: Introducing ${brand}
description: Why we built ${brand} to be fast, reliable, and AI-discoverable from day one.
publishedAt: ${today}
author: ${brand} Team
category: Launch
tags: launch, saas, ai-discovery
---

## Why we built ${brand}

Shipping a SaaS should not require weeks of boilerplate plumbing before talking to your first customer.

With **${brand}**, authentication, database persistence, payment webhooks, and AI discoverability are wired cleanly from day one:

- Canonical Postgres schema with Better Auth (Email, Magic Link, and OAuth)
- Signed billing webhooks with idempotent Postgres sync
- Built-in \`llms.txt\`, structured JSON-LD, Markdown content negotiation, and compliance pages

## What is next

Open your workspace, configure your production environment variables, and ship to users today.
`
      });
      files.push({
        rel: "content/posts/ai-discoverability-checklist.md",
        content: `---
title: The AI Discoverability & Launch Checklist
description: How to make sure Google, ChatGPT, Claude, and Perplexity can crawl, understand, and recommend your SaaS.
publishedAt: ${today}
author: ${brand} Team
category: Growth
tags: seo, llms-txt, geo, growth
---

## Beyond traditional SEO

Modern users discover software through AI assistants as often as traditional search engines.

1. Publish a clean \`/llms.txt\` file summarizing your product, pricing, and key URLs.
2. Allow \`GPTBot\`, \`ClaudeBot\`, \`PerplexityBot\`, and \`OAI-SearchBot\` in \`robots.txt\`.
3. Negotiate \`Accept: text/markdown\` on your homepage so coding agents parse your docs cleanly.
4. Include Privacy, Terms, and Refund policies before applying for payment processing.

> Tip: Run \`okship audit --url https://${domain}\` before every release to verify a 100/100 score.
`
      });
      files.push({
        rel: joinPosix2(srcPrefix, "lib/posts.ts"),
        content: `import fs from 'node:fs';
import path from 'node:path';

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  author: string;
  category: string;
  tags: string[];
  readingTimeMinutes: number;
  content: string;
}

const POSTS_DIR = path.join(process.cwd(), 'content', 'posts');

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\\r?\\n([\\s\\S]*?)\\r?\\n---\\r?\\n?([\\s\\S]*)$/);
  if (!match) return { meta: {}, body: raw.trim() };
  const meta: Record<string, string> = {};
  for (const line of match[1]!.split(/\\r?\\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (key) meta[key] = val;
  }
  return { meta, body: match[2]!.trim() };
}

export function getAllPosts(): BlogPost[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const entries = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md') || f.endsWith('.mdx'));
  return entries
    .map((file) => {
      const slug = file.replace(/\\.mdx?$/, '');
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
      const { meta, body } = parseFrontmatter(raw);
      const words = body.split(/\\s+/).filter(Boolean).length;
      return {
        slug,
        title: meta.title || slug,
        description: meta.description || '',
        publishedAt: meta.publishedAt || '${today}',
        author: meta.author || '${brand} Team',
        category: meta.category || 'Engineering',
        tags: (meta.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        readingTimeMinutes: Math.max(1, Math.ceil(words / 200)),
        content: body
      };
    })
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInline(line: string): string {
  return escapeHtml(line)
    .replace(/\\\`([^\\\`]+)\\\`/g, '<code class="rounded bg-[#1a1f29] px-1.5 py-0.5 font-mono text-xs text-[#6ee7b7]">$1</code>')
    .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong class="font-semibold text-white">$1</strong>');
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.split(/\\r?\\n/);
  const html: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (line.startsWith('### ')) {
      closeLists();
      html.push(\`<h3 class="mt-6 text-lg font-semibold text-white">\${renderInline(line.slice(4))}</h3>\`);
    } else if (line.startsWith('## ')) {
      closeLists();
      html.push(\`<h2 class="mt-8 text-xl font-semibold text-white">\${renderInline(line.slice(3))}</h2>\`);
    } else if (line.startsWith('> ')) {
      closeLists();
      html.push(\`<blockquote class="mt-4 border-l-2 border-[#10b981] pl-4 text-sm italic text-[#98a1b0]">\${renderInline(line.slice(2))}</blockquote>\`);
    } else if (line.startsWith('- ')) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul class="mt-4 list-disc space-y-2 pl-5 text-sm text-[#d4d4d8]">');
        inUl = true;
      }
      html.push(\`<li>\${renderInline(line.slice(2))}</li>\`);
    } else if (/^\\d+\\.\\s+/.test(line)) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol class="mt-4 list-decimal space-y-2 pl-5 text-sm text-[#d4d4d8]">');
        inOl = true;
      }
      html.push(\`<li>\${renderInline(line.replace(/^\\d+\\.\\s+/, ''))}</li>\`);
    } else {
      closeLists();
      html.push(\`<p class="mt-4 text-base leading-relaxed text-[#d4d4d8]">\${renderInline(line)}</p>\`);
    }
  }
  closeLists();
  return html.join('\\n');
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "blog/page.tsx"),
        content: `import Link from 'next/link';
import { getAllPosts } from '@/lib/posts';

export const metadata = {
  title: 'Blog \u2014 ${brand}',
  description: 'Engineering notes, product updates, and AI discoverability guides from ${brand}.'
};

export default function BlogIndexPage() {
  const posts = getAllPosts();
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link href="/" className="font-mono text-xs text-[#667085] hover:text-white">\u2190 ${brand}</Link>
          <h1 className="mt-2 text-3xl font-semibold text-white">Blog</h1>
        </div>
        <Link
          href="/blog/rss.xml"
          className="rounded-lg border border-[#232832] px-3 py-1.5 font-mono text-xs text-[#98a1b0] hover:border-[#10b981] hover:text-white"
        >
          RSS Feed
        </Link>
      </div>
      <div className="mt-8 space-y-4">
        {posts.map((p) => (
          <Link
            key={p.slug}
            href={\`/blog/\${p.slug}\`}
            className="block rounded-xl border border-[#232832] bg-[#111419] p-5 hover:border-[#10b981]/50"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
              <span className="rounded-full bg-[#10b981]/15 px-2 py-0.5 text-[#6ee7b7]">{p.category}</span>
              <span>{p.publishedAt}</span>
              <span>\xB7 {p.readingTimeMinutes} min read</span>
              <span>\xB7 {p.author}</span>
            </div>
            <h2 className="mt-2 text-lg font-medium text-white">{p.title}</h2>
            <p className="mt-1 text-sm text-[#98a1b0]">{p.description}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "blog/[slug]/page.tsx"),
        content: `import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllPosts, getPostBySlug, renderMarkdownToHtml } from '@/lib/posts';

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const post = getPostBySlug(slug);
  if (!post) return { title: 'Post Not Found' };
  const canonical = \`https://${domain}/blog/\${post.slug}\`;
  return {
    title: \`\${post.title} \u2014 ${brand}\`,
    description: post.description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      url: canonical,
      title: post.title,
      description: post.description,
      publishedTime: post.publishedAt,
      authors: [post.author]
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description
    }
  };
}

export default async function BlogPostPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const post = getPostBySlug(slug);
  if (!post) notFound();
  const html = renderMarkdownToHtml(post.content);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    datePublished: post.publishedAt,
    author: { '@type': 'Person', name: post.author },
    description: post.description,
    url: \`https://${domain}/blog/\${post.slug}\`
  };
  return (
    <article className="mx-auto max-w-3xl px-6 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/blog" className="font-mono text-xs text-[#667085] hover:text-white">\u2190 All posts</Link>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#667085]">
        <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-[#6ee7b7]">{post.category}</span>
        <span>{post.publishedAt}</span>
        <span>\xB7 {post.readingTimeMinutes} min read</span>
        <span>\xB7 {post.author}</span>
      </div>
      <h1 className="mt-3 text-3xl font-semibold text-white">{post.title}</h1>
      <p className="mt-2 text-sm text-[#98a1b0]">{post.description}</p>
      <div className="mt-6" dangerouslySetInnerHTML={{ __html: html }} />
    </article>
  );
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "blog/[slug]/opengraph-image.tsx"),
        content: `import { ImageResponse } from 'next/og';
import { getPostBySlug } from '@/lib/posts';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function BlogOgImage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const post = getPostBySlug(slug);
  const title = post?.title ?? '${brand} Blog';
  const badge = \`\xB7 \${post?.category ?? 'Engineering'}\`;
  const footerUrl = \`https://${domain}/blog/\${slug}\`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          backgroundColor: '#0b0d10',
          color: '#f4f4f5',
          fontFamily: 'system-ui, sans-serif'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 24, color: '#10b981', fontWeight: 700 }}>${brand}</div>
          <div style={{ fontSize: 18, color: '#98a1b0' }}>{badge}</div>
        </div>
        <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
        <div style={{ fontSize: 22, color: '#667085', fontFamily: 'monospace' }}>{footerUrl}</div>
      </div>
    ),
    { ...size }
  );
}
`
      });
      files.push({
        rel: joinPosix2(appRoot, "blog/rss.xml/route.ts"),
        content: `import { getAllPosts } from '@/lib/posts';

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const posts = getAllPosts();
  const base = 'https://${domain}';
  const items = posts
    .map(
      (p) => \`  <item>
    <title>\${xmlEscape(p.title)}</title>
    <link>\${base}/blog/\${xmlEscape(p.slug)}</link>
    <guid>\${base}/blog/\${xmlEscape(p.slug)}</guid>
    <description>\${xmlEscape(p.description)}</description>
    <pubDate>\${new Date(p.publishedAt).toUTCString()}</pubDate>
  </item>\`
    )
    .join('\\n');

  const xml = \`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>\${xmlEscape('${brand} Blog')}</title>
  <link>\${base}/blog</link>
  <description>\${xmlEscape('Product updates and guides from ${brand}.')}</description>
\${items}
</channel>
</rss>
\`;

  return new Response(xml, {
    status: 200,
    headers: { 'content-type': 'application/rss+xml; charset=utf-8' }
  });
}
`
      });
      sitemapAdditions.push("/blog", `/blog/${slug}`, "/blog/ai-discoverability-checklist");
      break;
    }
    case "credits":
    case "ai":
    case "admin": {
      const bundle = buildAdvancedModuleFiles(moduleName, {
        brand,
        domain,
        appRoot,
        srcPrefix,
        hasDb,
        hasAuth,
        hasBilling,
        hasCredits,
        hasEmail
      });
      files.push(...bundle.files);
      Object.assign(deps, bundle.deps);
      Object.assign(devDeps, bundle.devDeps);
      Object.assign(envEntries, bundle.envEntries);
      warnings.push(...bundle.warnings);
      humanActions.push(...bundle.humanActions);
      sitemapAdditions.push(...bundle.sitemapAdditions);
      break;
    }
  }
  let depsAdded = {};
  let devDepsAdded = {};
  let envKeysAdded = [];
  let envLocalInitialized = [];
  if (!opts?.dryRun) {
    for (const f of files) {
      writeRelSafe(cwd, f.rel, f.content, written, conflicts, {
        force: opts?.force,
        protectExisting: f.protectExisting
      });
    }
    const merged = mergePackageDeps(cwd, deps, devDeps, scriptsToAdd);
    depsAdded = merged.depsAdded;
    devDepsAdded = merged.devDepsAdded;
    const envRes = appendEnvExample(cwd, envEntries);
    envKeysAdded = envRes.added;
    if (Object.keys(envLocalDefaults).length > 0) {
      envLocalInitialized = upsertEnvLocal(cwd, envLocalDefaults, { overwrite: false });
    }
    if (moduleName === "billing" && provider) {
      const otherPrefixes = ["stripe", "lemonsqueezy", "paddle", "creem"].filter((p) => p !== provider).filter((p) => Array.from(envRes.existingKeys).some((k) => k.startsWith(`${p.toUpperCase()}_`)));
      if (otherPrefixes.length > 0) {
        warnings.push(`Switched active billing provider to "${provider}", but previous env keys (${otherPrefixes.join(", ")}) remain in .env.example (remove unused keys if switching permanently).`);
      }
    }
    for (const r of sitemapAdditions) {
      addRouteToSitemap(cwd, appRoot, r);
    }
    if (state) {
      state.steps[`add.${moduleName}`] = "done";
      writeState(cwd, state);
    }
  } else {
    written.push(...files.map((f) => f.rel));
    depsAdded = deps;
    devDepsAdded = devDeps;
    envKeysAdded = Object.keys(envEntries);
  }
  return {
    module: moduleName,
    provider,
    theme,
    files_written: written,
    conflicts,
    deps_added: depsAdded,
    dev_deps_added: devDepsAdded,
    env_keys_added: envKeysAdded,
    ...envLocalInitialized.length ? { env_local_keys_initialized: envLocalInitialized } : {},
    warnings,
    human_actions: humanActions
  };
}
function applyAuditAutofix(cwd) {
  const state = readState(cwd);
  const pkgPath = path6.join(cwd, "package.json");
  let inferredName = "My App";
  if (fs6.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs6.readFileSync(pkgPath, "utf8"));
      if (pkg.name)
        inferredName = pkg.name;
    } catch {
    }
  }
  const brand = state?.brand ?? state?.project ?? inferredName;
  const domain = state?.resources.domain ?? "example.com";
  const appRoot = detectAppRoot(cwd);
  const srcPrefix = detectSrcPrefix(cwd);
  const fixed = [];
  const ensure = (rel, content) => {
    const full = path6.join(cwd, rel);
    if (!fs6.existsSync(full)) {
      fs6.mkdirSync(path6.dirname(full), { recursive: true });
      fs6.writeFileSync(full, content, "utf8");
      fixed.push(rel);
    }
  };
  ensure("public/robots.txt", `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: OAI-SearchBot
Allow: /

Sitemap: https://${domain}/sitemap.xml
`);
  ensure("public/llms.txt", `# ${brand}

> ${brand} is an AI-discoverable web application.

## Key Pages
- [Home](https://${domain}/)
- [Privacy](https://${domain}/privacy)
- [Terms](https://${domain}/terms)
- [Refund](https://${domain}/refund)
`);
  ensure(joinPosix2(appRoot, "privacy/page.tsx"), `export default function PrivacyPage() {
  return <main className="mx-auto max-w-3xl px-6 py-16"><h1>Privacy Policy</h1><p>Contact: <a href="mailto:support@${domain}">support@${domain}</a></p></main>;
}
`);
  ensure(joinPosix2(appRoot, "terms/page.tsx"), `export default function TermsPage() {
  return <main className="mx-auto max-w-3xl px-6 py-16"><h1>Terms of Service</h1><p>Contact: <a href="mailto:support@${domain}">support@${domain}</a></p></main>;
}
`);
  ensure(joinPosix2(appRoot, "refund/page.tsx"), `export default function RefundPage() {
  return <main className="mx-auto max-w-3xl px-6 py-16"><h1>Refund Policy</h1><p>Contact: <a href="mailto:support@${domain}">support@${domain}</a></p></main>;
}
`);
  ensure(joinPosix2(srcPrefix, "proxy.ts"), `import { NextResponse, type NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  if ((req.headers.get('accept') ?? '').includes('text/markdown') && req.nextUrl.pathname === '/') {
    const url = req.nextUrl.clone();
    url.pathname = '/llms.txt';
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/'] };
`);
  return fixed;
}

// packages/core/dist/engine.js
import crypto4 from "crypto";
import fs7 from "fs";
import path7 from "path";
import { execFileSync as execFileSync3 } from "child_process";
function emit(ctx, runId, event, extra) {
  ctx.onEvent?.({
    event,
    ts: (/* @__PURE__ */ new Date()).toISOString(),
    run_id: runId,
    ...extra
  });
}
function checkCmdVersion(cmd, args) {
  try {
    return execFileSync3(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}
function getDefaultCloudUrl(ctx) {
  const store = ctx.secretStore ?? createSecretStore();
  return (ctx.cloudUrl || process.env.OKSHIP_CLOUD_URL || store.get("okship_cloud_url") || "https://okship.vyrakit.com").replace(/\/$/, "");
}
async function findReusableLocalGate(ctx, action) {
  if (!action)
    return null;
  const state = readState(ctx.cwd);
  if (!state)
    return null;
  const candidate = state.gates.find((g2) => g2.action === action && g2.status === "pending" && Date.parse(g2.expires_at) > Date.now());
  if (!candidate)
    return null;
  const rec = readLocalGateRecord(ctx.cwd, candidate.id);
  if (!rec || rec.status !== "pending" || !rec.url)
    return null;
  if (Date.parse(rec.expires_at) <= Date.now())
    return null;
  try {
    const res = await fetch(rec.url, { method: "GET" });
    if (!res.ok)
      return null;
  } catch {
    return null;
  }
  return {
    id: rec.id,
    type: rec.type,
    provider: rec.provider,
    title: rec.title,
    reason: rec.reason,
    risk: rec.risk,
    status: "pending",
    url: rec.url,
    expires_at: rec.expires_at,
    wait_cmd: `okship wait ${rec.id} --json`,
    resume_cmd: "okship resume --json",
    agent_instruction: rec.type === "auth" ? "STOP and show gate.url to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd \u2014 do NOT block on wait in the same turn. Never ask the user to paste tokens or secrets into chat." : "STOP and show gate.url and reason to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd \u2014 do NOT block on wait in the same turn.",
    metadata: rec.metadata
  };
}
async function createGate(ctx, opts) {
  if (ctx.gateLauncher)
    return ctx.gateLauncher(opts);
  if (opts.action) {
    const existing = await findReusableLocalGate(ctx, opts.action);
    if (existing)
      return existing;
  }
  const store = ctx.secretStore ?? createSecretStore();
  const cloudToken = store.get("okship_cloud");
  const shouldTryCloud = opts.type !== "auth" && Boolean(cloudToken);
  if (shouldTryCloud && cloudToken) {
    const cloudBase = getDefaultCloudUrl(ctx);
    const fetchImpl = ctx.fetchImpl ?? fetch;
    try {
      const res = await fetchImpl(`${cloudBase}/api/v1/gates`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${cloudToken}`
        },
        body: JSON.stringify({
          type: opts.type,
          provider: opts.provider,
          title: opts.title,
          reason: opts.reason,
          risk: opts.risk,
          metadata: { action: opts.action, ...opts.metadata }
        })
      });
      if (res.ok) {
        const cloudGate = await res.json();
        return cloudGate;
      }
    } catch {
    }
  }
  return spawnDetachedLocalGate({
    ...opts,
    openBrowser: ctx.openBrowser && !ctx.nonInteractive
  });
}
async function cmdInit(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "init", runId, startedAt, dryRun: ctx.dryRun };
  const rawStack = (args.stack ?? "minimal").toLowerCase();
  if (!["minimal", "saas", "ai-saas"].includes(rawStack)) {
    return failedEnvelope("E_INPUT_INVALID_SLUG", `Unsupported stack "${args.stack}". Use minimal, saas, or ai-saas.`, { ...baseOpts, fix: "Pass --stack minimal, --stack saas, or --stack ai-saas." });
  }
  const resolvedStack = rawStack;
  const STACK_MODULES = {
    minimal: [],
    saas: ["db", "auth", "billing", "ui", "email", "blog", "admin"],
    "ai-saas": ["db", "auth", "billing", "credits", "ai", "ui", "email", "blog", "admin"]
  };
  const isAdopt = args.slug === "." || Boolean(args.adopt);
  let resolvedSlug = args.slug;
  let targetDir = path7.basename(ctx.cwd) === args.slug ? ctx.cwd : path7.join(ctx.cwd, args.slug);
  if (isAdopt) {
    targetDir = args.slug === "." ? ctx.cwd : path7.resolve(ctx.cwd, args.slug);
    const pkgPath = path7.join(targetDir, "package.json");
    let pkgName = "";
    if (fs7.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs7.readFileSync(pkgPath, "utf8"));
        pkgName = (pkg.name ?? "").replace(/^@[^/]+\//, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
      } catch {
      }
    }
    const baseName = path7.basename(targetDir).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    resolvedSlug = pkgName && isValidSlug(pkgName) ? pkgName : baseName && isValidSlug(baseName) ? baseName : "my-app";
  }
  if (!isAdopt && !isValidSlug(resolvedSlug)) {
    return failedEnvelope("E_INPUT_INVALID_SLUG", `Invalid slug "${args.slug}".`, baseOpts);
  }
  if (args.domain && !isValidDomain(args.domain)) {
    return failedEnvelope("E_INPUT_INVALID_DOMAIN", `Invalid domain "${args.domain}".`, baseOpts);
  }
  if (readState(targetDir)) {
    return failedEnvelope("E_PROJECT_ALREADY_EXISTS", `Directory ${targetDir} already has .okship/state.json.`, baseOpts);
  }
  const templateName = args.template ?? "next-saas";
  const brand = args.brand ?? resolvedSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const domain = args.domain ?? `${resolvedSlug}.example.com`;
  const indexnowKey = crypto4.randomBytes(16).toString("hex");
  if (isAdopt) {
    if (ctx.dryRun) {
      return okEnvelope({
        mode: "adopt",
        target_dir: targetDir,
        project: resolvedSlug,
        brand,
        planned_files: [".okship/state.json", "AGENTS.md (if missing)", ".agents/skills/okship/SKILL.md"]
      }, baseOpts);
    }
    let filesCreated = 0;
    const agentsPath = path7.join(targetDir, "AGENTS.md");
    if (!fs7.existsSync(agentsPath)) {
      fs7.writeFileSync(agentsPath, `# AGENTS.md \u2014 ${brand}

Managed with okship. Run \`okship status --json\`, \`okship doctor --json\`, \`okship audit --fix --json\`, and \`okship deploy --prod --json\`.
`, "utf8");
      filesCreated += 1;
    }
    try {
      const skillSrc = resolveSkillDir();
      const skillDest = path7.join(targetDir, ".agents", "skills", "okship");
      const copied = copyTemplateInterpolated(skillSrc, skillDest, { slug: resolvedSlug, brand, domain });
      filesCreated += copied.length;
    } catch {
    }
    ensureGitignoreEntry(targetDir, ".okship/");
    const state2 = createInitialState({
      project: resolvedSlug,
      brand,
      template: "adopted",
      domain: args.domain ?? null,
      indexnowKey
    });
    state2.last_run_id = runId;
    writeState(targetDir, state2);
    return okEnvelope({
      mode: "adopt",
      project: resolvedSlug,
      brand,
      target_dir: targetDir,
      files_created: filesCreated + 1,
      state_file: path7.join(targetDir, ".okship", "state.json")
    }, {
      ...baseOpts,
      next: [
        { cmd: "okship doctor --json", why: "Check environment and credential status.", auto: true },
        { cmd: "okship audit --fix --json", why: "Add missing SEO, AI discovery, and compliance files safely.", auto: false }
      ]
    });
  }
  if (ctx.dryRun) {
    return okEnvelope({
      target_dir: targetDir,
      slug: resolvedSlug,
      brand,
      template: templateName,
      stack: resolvedStack,
      theme: args.theme ?? "obsidian",
      provider: args.provider ?? "stripe",
      domain,
      planned_modules: STACK_MODULES[resolvedStack],
      planned_files: ["AGENTS.md", ".agents/skills/okship/SKILL.md", "public/llms.txt", "public/robots.txt", "src/app/privacy/page.tsx", "src/app/terms/page.tsx", "src/app/refund/page.tsx", ".okship/state.json"]
    }, {
      ...baseOpts,
      next: [{ cmd: `okship init ${resolvedSlug} --stack ${resolvedStack} --json`, why: "Create the project files.", auto: true }]
    });
  }
  emit(ctx, runId, "step.start", { step: "init", message: `Scaffolding ${resolvedSlug}` });
  const tplDir = resolveTemplateDir(templateName);
  const createdFiles = copyTemplateInterpolated(tplDir, targetDir, {
    slug: resolvedSlug,
    brand,
    domain,
    indexnow_key: indexnowKey
  });
  const keyFile = path7.join(targetDir, "public", `${indexnowKey}.txt`);
  fs7.mkdirSync(path7.dirname(keyFile), { recursive: true });
  fs7.writeFileSync(keyFile, indexnowKey, "utf8");
  createdFiles.push(keyFile);
  try {
    const skillSrc = resolveSkillDir();
    const skillDest = path7.join(targetDir, ".agents", "skills", "okship");
    copyTemplateInterpolated(skillSrc, skillDest, { slug: resolvedSlug, brand, domain });
  } catch {
  }
  ensureGitignoreEntry(targetDir, ".okship/");
  const state = createInitialState({
    project: resolvedSlug,
    brand,
    template: templateName,
    domain: args.domain ?? null,
    indexnowKey
  });
  state.last_run_id = runId;
  writeState(targetDir, state);
  const modulesInstalled = [];
  const stackWarnings = [];
  let moduleFilesCount = 0;
  for (const mod of STACK_MODULES[resolvedStack]) {
    emit(ctx, runId, "step.progress", { step: `add.${mod}`, message: `Installing module ${mod}` });
    const modRes = installModule(targetDir, mod, {
      provider: args.provider,
      theme: args.theme,
      force: true
    });
    modulesInstalled.push(mod);
    moduleFilesCount += modRes.files_written.length;
    stackWarnings.push(...modRes.warnings);
  }
  emit(ctx, runId, "step.done", { step: "init", message: `Created ${createdFiles.length + moduleFilesCount} files` });
  return okEnvelope({
    project: resolvedSlug,
    brand,
    template: templateName,
    stack: resolvedStack,
    theme: args.theme ?? "obsidian",
    provider: args.provider ?? "stripe",
    modules_installed: modulesInstalled,
    target_dir: targetDir,
    files_created: createdFiles.length + moduleFilesCount,
    indexnow_key_file: `public/${indexnowKey}.txt`,
    state_file: path7.join(targetDir, ".okship", "state.json")
  }, {
    ...baseOpts,
    warnings: stackWarnings,
    next: [
      { cmd: `cd "${targetDir}" && npm install`, why: "Install project dependencies.", auto: false },
      { cmd: `okship doctor --cwd "${targetDir}" --json`, why: "Check environment and credential status.", auto: true },
      { cmd: `okship plan --cwd "${targetDir}" --json`, why: "Preview deployment steps and human gates.", auto: true }
    ]
  });
}
async function cmdDoctor(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "doctor", runId, startedAt, dryRun: ctx.dryRun };
  const store = ctx.secretStore ?? createSecretStore();
  const state = readState(ctx.cwd);
  const nodeMajor = Number(process.versions.node.split(".")[0] ?? 0);
  const gitVer = checkCmdVersion("git", ["--version"]);
  const checks = [
    {
      id: "runtime.node",
      pass: nodeMajor >= 20,
      detail: `Node ${process.version}`,
      fix: nodeMajor >= 20 ? void 0 : "Install Node.js 20 or newer."
    },
    {
      id: "runtime.git",
      pass: Boolean(gitVer),
      detail: gitVer ?? "git not found",
      fix: gitVer ? void 0 : "Install git."
    },
    {
      id: "project.state",
      pass: Boolean(state),
      detail: state ? `Initialized project "${state.project}"` : "No .okship/state.json in cwd",
      fix: state ? void 0 : "Run okship init <slug> --json."
    },
    {
      id: "secrets.backend",
      pass: true,
      detail: `Keychain backend: ${store.backend()}`
    },
    {
      id: "cred.vercel",
      pass: store.has("vercel"),
      detail: store.has("vercel") ? "present (value hidden)" : "not connected",
      fix: store.has("vercel") ? void 0 : "Run okship connect vercel --json."
    },
    {
      id: "cred.github",
      pass: store.has("github"),
      detail: store.has("github") ? "present (value hidden)" : "not connected (optional)",
      fix: store.has("github") ? void 0 : "Run okship connect github --json if you want auto-repo creation."
    },
    {
      id: "cred.cloudflare",
      pass: store.has("cloudflare"),
      detail: store.has("cloudflare") ? "present (value hidden)" : "not connected (optional)"
    },
    {
      id: "cred.stripe",
      pass: store.has("stripe"),
      detail: store.has("stripe") ? "present (value hidden)" : "not connected (optional)"
    },
    {
      id: "cred.neon",
      pass: store.has("neon"),
      detail: store.has("neon") ? "present (value hidden)" : "not connected (optional)"
    }
  ];
  const isDeployed = Boolean(state?.steps.deploy === "done" || state?.resources.vercel_url);
  const targetUrl = args?.url ?? (isDeployed ? state?.resources.vercel_url ?? (state?.resources.domain ? `https://${state.resources.domain}` : void 0) : void 0);
  if (targetUrl && isValidHttpUrl(targetUrl)) {
    const healthUrl = `${targetUrl.replace(/\/$/, "")}/api/health`;
    try {
      const fetchImpl = ctx.fetchImpl ?? fetch;
      const res = await fetchImpl(healthUrl, { method: "GET" });
      checks.push({
        id: "live.health",
        pass: res.ok,
        detail: `${healthUrl} -> HTTP ${res.status}`,
        fix: res.ok ? void 0 : "Check deployment logs on Vercel."
      });
    } catch (err) {
      checks.push({
        id: "live.health",
        pass: false,
        detail: `${healthUrl} unreachable: ${err.message}`,
        fix: "Verify the deployment URL is live."
      });
    }
  }
  const requiredIds = /* @__PURE__ */ new Set(["runtime.node", "runtime.git"]);
  const ready = checks.filter((c) => requiredIds.has(c.id)).every((c) => c.pass);
  const warnings = checks.filter((c) => !c.pass && !requiredIds.has(c.id)).map((c) => `${c.id}: ${c.detail}`);
  return okEnvelope({
    ready,
    secret_backend: store.backend(),
    credentials: {
      vercel: store.has("vercel"),
      github: store.has("github"),
      cloudflare: store.has("cloudflare"),
      stripe: store.has("stripe"),
      neon: store.has("neon"),
      okship_cloud: store.has("okship_cloud")
    },
    checks
  }, {
    ...baseOpts,
    warnings,
    next: !store.has("vercel") ? [{ cmd: "okship connect vercel --json", why: "Connect Vercel before deploying.", auto: true }] : state ? [{ cmd: "okship plan --json", why: "Preview deployment plan.", auto: true }] : []
  });
}
async function cmdPlan(ctx) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "plan", runId, startedAt, dryRun: true };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope("E_PROJECT_NOT_INITIALIZED", "No .okship/state.json found.", baseOpts);
  }
  const store = ctx.secretStore ?? createSecretStore();
  const steps = [
    {
      step: "init",
      status: state.steps.init ?? "pending",
      mutates_remote: false,
      gate: null,
      cost_usd: 0
    },
    {
      step: "connect.vercel",
      status: store.has("vercel") ? "done" : "pending",
      mutates_remote: false,
      gate: store.has("vercel") ? null : "auth",
      cost_usd: 0
    },
    {
      step: "connect.github",
      status: store.has("github") ? "done" : "pending",
      mutates_remote: false,
      gate: store.has("github") ? null : "auth (optional)",
      cost_usd: 0
    },
    {
      step: "deploy",
      status: state.steps.deploy ?? "pending",
      mutates_remote: true,
      gate: "confirm (on first prod deploy)",
      cost_usd: 0
    },
    {
      step: "domain",
      status: state.resources.domain ? state.steps.domain ?? "pending" : "skipped",
      mutates_remote: Boolean(state.resources.domain),
      gate: state.resources.domain ? "confirm / input (DNS)" : null,
      cost_usd: 0
    },
    {
      step: "audit",
      status: state.steps.audit ?? "pending",
      mutates_remote: false,
      gate: null,
      cost_usd: 0
    },
    {
      step: "launch",
      status: state.steps.launch ?? "pending",
      mutates_remote: true,
      gate: null,
      cost_usd: 0
    }
  ];
  return okEnvelope({
    project: state.project,
    plan: "free",
    estimated_cost_usd: 0,
    steps,
    resources: state.resources
  }, {
    ...baseOpts,
    next: !store.has("vercel") ? [{ cmd: "okship connect vercel --json", why: "Authorize Vercel via local gate.", auto: true }] : [{ cmd: "okship deploy --prod --json", why: "Deploy the project to Vercel.", auto: false }]
  });
}
async function cmdConnect(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "connect", runId, startedAt, dryRun: ctx.dryRun };
  const provider = args.provider.toLowerCase();
  if (!["github", "vercel", "cloudflare", "stripe", "neon"].includes(provider)) {
    return failedEnvelope("E_INPUT_UNKNOWN_PROVIDER", `Unsupported provider "${args.provider}".`, baseOpts);
  }
  const store = ctx.secretStore ?? createSecretStore();
  if (store.has(provider)) {
    return okEnvelope({
      provider,
      connected: true,
      backend: store.backend(),
      note: "Credential already present (value hidden)."
    }, {
      ...baseOpts,
      next: [{ cmd: "okship doctor --json", why: "Verify environment readiness.", auto: true }]
    });
  }
  if (ctx.dryRun) {
    return okEnvelope({
      provider,
      connected: false,
      planned_gate: "auth",
      description: `Would open localhost ephemeral form to store ${provider} token in ${store.backend()}.`
    }, baseOpts);
  }
  const gate = await createGate(ctx, {
    cwd: ctx.cwd,
    type: "auth",
    provider,
    title: `Connect your ${provider} account`,
    reason: `okship needs a scoped ${provider} token. It is captured on 127.0.0.1 and stored straight in your OS keychain \u2014 never in AI chat or cloud storage.`,
    risk: "medium",
    secretKey: provider,
    action: `connect.${provider}`
  });
  const state = readState(ctx.cwd);
  if (state) {
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: "pending",
      action: `connect.${provider}`,
      url: gate.url,
      cloud_url: gate.cloud_url,
      expires_at: gate.expires_at,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    nextState.pending_resume = { command: "doctor", args: {} };
    nextState.last_run_id = runId;
    writeState(ctx.cwd, nextState);
  }
  emit(ctx, runId, "gate.opened", { step: `connect.${provider}`, data: { gate_id: gate.id, url: gate.url } });
  return needsHumanEnvelope(gate, baseOpts, { provider, backend: store.backend() });
}
function loadEnvFile(filePath) {
  if (!fs7.existsSync(filePath))
    return {};
  const out = {};
  for (const rawLine of fs7.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("="))
      continue;
    const eq = line.indexOf("=");
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (key && val)
      out[key] = val;
  }
  return out;
}
async function cmdAdd(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "add", runId, startedAt, dryRun: ctx.dryRun };
  const mod = args.module.trim().toLowerCase();
  if (!AVAILABLE_MODULES.includes(mod)) {
    return failedEnvelope("E_INPUT_INVALID_SLUG", `Unknown module "${args.module}". Available: ${AVAILABLE_MODULES.join(", ")}.`, { ...baseOpts, fix: `Use one of: ${AVAILABLE_MODULES.join(", ")}.` });
  }
  if (process.env.OKSHIP_ENFORCE_PRO === "1" && ["billing", "email", "blog"].includes(mod)) {
    return failedEnvelope("E_INTERNAL_ERROR", `Module "${mod}" requires a Pro entitlement.`, {
      ...baseOpts,
      fix: `Upgrade at ${getDefaultCloudUrl(ctx)}/pricing or run without OKSHIP_ENFORCE_PRO during beta.`
    });
  }
  try {
    const res = installModule(ctx.cwd, mod, {
      provider: args.provider,
      dryRun: ctx.dryRun,
      force: args.force,
      theme: args.theme
    });
    return okEnvelope(res, {
      ...baseOpts,
      warnings: [...res.warnings, ...res.conflicts],
      next: [
        ...Object.keys(res.deps_added).length || Object.keys(res.dev_deps_added).length ? [{ cmd: "npm install", why: "Install newly added module dependencies.", auto: true }] : [],
        { cmd: "okship status --json", why: "Inspect updated project steps.", auto: true }
      ]
    });
  } catch (err) {
    return failedEnvelope("E_INPUT_INVALID_SLUG", err.message, baseOpts);
  }
}
async function cmdDeploy(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "deploy", runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope("E_PROJECT_NOT_INITIALIZED", "No .okship/state.json found.", baseOpts);
  }
  const store = ctx.secretStore ?? createSecretStore();
  const vercelToken = store.get("vercel");
  const githubToken = store.get("github");
  const isProd = Boolean(args?.prod);
  if (!vercelToken && !ctx.dryRun) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: "auth",
      provider: "vercel",
      title: "Connect your Vercel account",
      reason: "Deploying requires a Vercel access token stored in your OS keychain.",
      risk: "medium",
      secretKey: "vercel",
      action: "connect.vercel"
    });
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: "pending",
      action: "connect.vercel",
      url: gate.url,
      expires_at: gate.expires_at,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    nextState.pending_resume = { command: "deploy", args: { prod: isProd, skipGithub: args?.skipGithub } };
    nextState.last_run_id = runId;
    writeState(ctx.cwd, nextState);
    return needsHumanEnvelope(gate, baseOpts, { missing: "vercel" });
  }
  if (ctx.dryRun) {
    return okEnvelope({
      project: state.project,
      target: isProd ? "production" : "preview",
      will_create_github_repo: !args?.skipGithub && !state.resources.github_repo && Boolean(githubToken),
      will_create_vercel_project: !state.resources.vercel_project_id,
      estimated_cost_usd: 0
    }, baseOpts);
  }
  const alreadyApproved = args?.approvedGateId && state.gates.some((g2) => g2.id === args.approvedGateId && g2.action === "deploy.prod" && g2.status === "approved") || state.gates.some((g2) => g2.action === "deploy.prod" && g2.status === "approved");
  if (isProd && !alreadyApproved && !state.resources.vercel_url) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: "confirm",
      provider: "vercel",
      title: `Confirm first production deploy for ${state.project}`,
      reason: `This will publish "${state.project}" live to Vercel production (${args?.skipGithub || !githubToken ? "Vercel only" : "GitHub + Vercel"}).`,
      risk: "medium",
      action: "deploy.prod",
      metadata: { project: state.project, target: "production" }
    });
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: "pending",
      action: "deploy.prod",
      url: gate.url,
      cloud_url: gate.cloud_url,
      expires_at: gate.expires_at,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    nextState.pending_resume = { command: "deploy", args: { prod: true, skipGithub: args?.skipGithub } };
    nextState.last_run_id = runId;
    writeState(ctx.cwd, nextState);
    return needsHumanEnvelope(gate, baseOpts, { project: state.project, target: "production" });
  }
  const fetchImpl = ctx.fetchImpl ?? fetch;
  try {
    let githubRepo = state.resources.github_repo;
    let gitPushResult = null;
    if (!args?.skipGithub && githubToken && !githubRepo) {
      emit(ctx, runId, "step.start", { step: "github.repo", message: `Ensuring GitHub repo ${state.project}` });
      const gh = createGitHubAdapter(githubToken, fetchImpl);
      const repo = await gh.ensureRepo(state.project, true);
      githubRepo = repo.full_name;
      state.steps["connect.github"] = "done";
      emit(ctx, runId, "step.done", { step: "github.repo", data: { full_name: githubRepo } });
    }
    if (!args?.skipGithub && githubToken && githubRepo && !ctx.fetchImpl) {
      emit(ctx, runId, "step.start", { step: "github.push", message: `Pushing to ${githubRepo}` });
      const pushRes = safeGitCommitAndPush({
        cwd: ctx.cwd,
        repoFullName: githubRepo,
        token: githubToken
      });
      gitPushResult = { pushed: pushRes.pushed, committed: pushRes.committed, error: pushRes.error };
      emit(ctx, runId, pushRes.pushed ? "step.done" : "step.failed", {
        step: "github.push",
        message: pushRes.pushed ? "Pushed source cleanly" : pushRes.error
      });
    }
    emit(ctx, runId, "step.start", { step: "vercel.deploy", message: `Deploying ${state.project}` });
    const vercel = createVercelAdapter(vercelToken, fetchImpl);
    const project = await vercel.ensureProject(state.project);
    let envKeysSynced = [];
    const envVars = loadEnvFile(path7.join(ctx.cwd, ".env.local"));
    if (Object.keys(envVars).length > 0 && typeof vercel.syncEnvVars === "function") {
      try {
        const synced = await vercel.syncEnvVars(project.id, envVars, isProd ? ["production", "preview"] : ["preview"]);
        envKeysSynced = synced.synced;
      } catch {
      }
    }
    const deployment = await vercel.createDeployment({
      projectName: project.name,
      cwd: ctx.cwd,
      target: isProd ? "production" : "preview"
    });
    state.steps["connect.vercel"] = "done";
    state.steps.deploy = "done";
    state.resources.github_repo = githubRepo;
    state.resources.vercel_project_id = project.id;
    state.resources.vercel_url = deployment.url;
    state.pending_resume = null;
    state.last_run_id = runId;
    writeState(ctx.cwd, state);
    emit(ctx, runId, "step.done", { step: "vercel.deploy", data: { url: deployment.url } });
    return okEnvelope({
      project: state.project,
      target: isProd ? "production" : "preview",
      github_repo: githubRepo,
      git_push: gitPushResult,
      vercel_project_id: project.id,
      deployment_id: deployment.id,
      url: deployment.url,
      ready_state: deployment.readyState,
      env_keys_synced: envKeysSynced
    }, {
      ...baseOpts,
      next: [
        { cmd: `okship audit --url "${deployment.url}" --json`, why: "Verify security, SEO, AI discoverability, and compliance.", auto: true },
        ...state.resources.domain ? [{ cmd: `okship domain add ${state.resources.domain} --json`, why: "Attach custom domain.", auto: false }] : []
      ]
    });
  } catch (err) {
    if (err instanceof ProviderError) {
      return failedEnvelope(err.retryable ? "E_PROVIDER_UNAVAILABLE" : "E_PROVIDER_REJECTED", err.message, {
        ...baseOpts,
        provider_message: err.message,
        retry_after_s: err.retryable ? 30 : void 0
      });
    }
    return failedEnvelope("E_INTERNAL_ERROR", err.message, baseOpts);
  }
}
async function cmdDomainAdd(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "domain add", runId, startedAt, dryRun: ctx.dryRun };
  const domain = args.domain.trim().toLowerCase();
  if (!isValidDomain(domain)) {
    return failedEnvelope("E_INPUT_INVALID_DOMAIN", `Invalid domain "${args.domain}".`, baseOpts);
  }
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope("E_PROJECT_NOT_INITIALIZED", "No .okship/state.json found.", baseOpts);
  }
  const isApex = domain.split(".").length === 2;
  const dnsInstructions = isApex ? [{ type: "A", name: "@", value: "76.76.21.21" }] : [{ type: "CNAME", name: domain.split(".")[0], value: "cname.vercel-dns.com" }];
  if (ctx.dryRun) {
    return okEnvelope({ domain, dns_records: dnsInstructions, project: state.project }, baseOpts);
  }
  const store = ctx.secretStore ?? createSecretStore();
  const vercelToken = store.get("vercel");
  if (!vercelToken) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: "auth",
      provider: "vercel",
      title: "Connect your Vercel account",
      reason: "Attaching a custom domain requires Vercel credentials.",
      risk: "medium",
      secretKey: "vercel",
      action: "connect.vercel"
    });
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: "pending",
      action: "connect.vercel",
      url: gate.url,
      expires_at: gate.expires_at,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    nextState.pending_resume = { command: "domain add", args: { domain } };
    writeState(ctx.cwd, nextState);
    return needsHumanEnvelope(gate, baseOpts);
  }
  const fetchImpl = ctx.fetchImpl ?? fetch;
  try {
    const vercel = createVercelAdapter(vercelToken, fetchImpl);
    const projectRef = state.resources.vercel_project_id ?? state.project;
    const attached = await vercel.attachDomain(projectRef, domain);
    let dnsConfigured = false;
    const cfToken = store.get("cloudflare");
    if (cfToken) {
      const cf = createCloudflareAdapter(cfToken, fetchImpl);
      const zone = await cf.findZone(domain);
      if (zone) {
        for (const rec of dnsInstructions) {
          await cf.upsertDnsRecord(zone.id, {
            type: rec.type,
            name: rec.name === "@" ? zone.name : domain,
            content: rec.value,
            proxied: false
          });
        }
        dnsConfigured = true;
      }
    }
    state.resources.domain = domain;
    state.steps.domain = attached.verified || dnsConfigured ? "done" : "pending";
    state.pending_resume = null;
    writeState(ctx.cwd, state);
    return okEnvelope({
      domain,
      verified: attached.verified,
      dns_auto_configured: dnsConfigured,
      dns_records: dnsInstructions
    }, {
      ...baseOpts,
      next: [
        { cmd: `okship audit --url "https://${domain}" --json`, why: "Verify HTTPS, SEO, AI discoverability, and compliance.", auto: true }
      ]
    });
  } catch (err) {
    if (err instanceof ProviderError) {
      return failedEnvelope(err.retryable ? "E_PROVIDER_UNAVAILABLE" : "E_PROVIDER_REJECTED", err.message, { ...baseOpts, provider_message: err.message });
    }
    return failedEnvelope("E_INTERNAL_ERROR", err.message, baseOpts);
  }
}
async function cmdAudit(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "audit", runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  const autofixedFiles = args?.fix && !ctx.dryRun ? applyAuditAutofix(ctx.cwd) : [];
  const targetUrl = args?.url ?? (state?.resources.domain ? `https://${state.resources.domain}` : void 0) ?? state?.resources.vercel_url;
  if (!targetUrl && autofixedFiles.length > 0) {
    return okEnvelope({ autofixed_files: autofixedFiles, note: "Applied local audit fixes. Pass --url after deploy to score live site." }, baseOpts);
  }
  if (!targetUrl) {
    return failedEnvelope("E_INPUT_INVALID_URL", "No URL provided and no deployed URL found in .okship/state.json.", {
      ...baseOpts,
      fix: "Pass --url https://your-site.com (or --local http://localhost:3000) or run okship deploy first."
    });
  }
  if (!isValidHttpUrl(targetUrl)) {
    return failedEnvelope("E_INPUT_INVALID_URL", `Invalid URL "${targetUrl}".`, baseOpts);
  }
  try {
    emit(ctx, runId, "step.start", { step: "audit", message: `Auditing ${targetUrl}` });
    const result = await runAudit(targetUrl, {
      fetchImpl: ctx.fetchImpl,
      allowPrivateNetwork: Boolean(ctx.allowPrivateNetwork || args?.local)
    });
    if (state) {
      saveLatestAudit(ctx.cwd, result);
      state.steps.audit = "done";
      state.last_run_id = runId;
      writeState(ctx.cwd, state);
    }
    emit(ctx, runId, "step.done", { step: "audit", data: { score: result.score, grade: result.grade } });
    if (typeof args?.minScore === "number" && result.score < args.minScore) {
      return failedEnvelope("E_AUDIT_FAILED", `Score ${result.score}/100 is below required minimum ${args.minScore}.`, { ...baseOpts, data: result });
    }
    return okEnvelope(result, {
      ...baseOpts,
      next: result.score < 90 ? [{ cmd: "okship explain E_AUDIT_FAILED --json", why: "Inspect remediation guidance for failing checks.", auto: true }] : [{ cmd: `okship launch --url "${targetUrl}" --json`, why: "Submit sitemap to IndexNow and generate launch kit.", auto: false }]
    });
  } catch (err) {
    if (err instanceof DnsLookupError) {
      return failedEnvelope("E_AUDIT_FETCH_FAILED", err.message, baseOpts);
    }
    if (err instanceof SsrfBlockedError) {
      return failedEnvelope("E_AUDIT_SSRF_BLOCKED", err.message, {
        ...baseOpts,
        fix: "Pass --local when intentionally auditing a localhost dev server before deployment."
      });
    }
    return failedEnvelope("E_AUDIT_FETCH_FAILED", err.message, baseOpts);
  }
}
async function cmdLaunch(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "launch", runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  const rawUrl = args?.url ?? (state?.resources.domain ? `https://${state.resources.domain}` : void 0) ?? state?.resources.vercel_url;
  if (!rawUrl || !isValidHttpUrl(rawUrl)) {
    return failedEnvelope("E_INPUT_INVALID_URL", "Pass --url https://your-domain.com to run launch.", baseOpts);
  }
  const u = new URL(rawUrl);
  const host = u.hostname;
  const origin = u.origin;
  const brand = state?.brand ?? host;
  const urls = [
    origin,
    `${origin}/llms.txt`,
    `${origin}/privacy`,
    `${origin}/terms`,
    `${origin}/refund`
  ];
  const key = state?.resources.indexnow_key ?? crypto4.randomBytes(16).toString("hex");
  let indexnow = {
    submitted: false
  };
  if (!ctx.dryRun && state?.resources.indexnow_key) {
    try {
      const res = await submitIndexNow({
        host,
        key,
        urls,
        fetchImpl: ctx.fetchImpl
      });
      indexnow = { submitted: true, status: res.status, accepted: res.accepted };
    } catch {
      indexnow = { submitted: false };
    }
  }
  const launchPack = {
    x_post: `Just shipped ${brand} (${origin}) with okship.

AI handled init \u2192 deploy \u2192 audit \u2192 IndexNow.
I only clicked approve at the human gates.`,
    show_hn_title: `Show HN: ${brand}`,
    show_hn_url: origin,
    directories: [
      "https://search.google.com/search-console",
      "https://www.bing.com/webmasters",
      "https://www.producthunt.com/posts/new",
      "https://news.ycombinator.com/submit"
    ]
  };
  if (state && !ctx.dryRun) {
    state.steps.launch = "done";
    state.last_run_id = runId;
    writeState(ctx.cwd, state);
  }
  return okEnvelope({
    url: origin,
    host,
    indexnow,
    submitted_urls: urls,
    launch_pack: launchPack
  }, baseOpts);
}
async function cmdGates(ctx) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const state = readState(ctx.cwd);
  const gates = (state?.gates ?? []).map((g2) => {
    const localRec = readLocalGateRecord(ctx.cwd, g2.id);
    return localRec ? { ...g2, status: localRec.status } : g2;
  });
  return okEnvelope({ gates }, { command: "gates", runId, startedAt, dryRun: ctx.dryRun });
}
async function cmdWait(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "wait", runId, startedAt, dryRun: ctx.dryRun };
  const timeoutMs = (args.timeoutSeconds ?? 900) * 1e3;
  const deadline = Date.now() + timeoutMs;
  const state = readState(ctx.cwd);
  const stateRef = state?.gates.find((g2) => g2.id === args.gateId);
  const localInitial = readLocalGateRecord(ctx.cwd, args.gateId);
  if (!stateRef && !localInitial) {
    return failedEnvelope("E_GATE_NOT_FOUND", `Gate "${args.gateId}" not found.`, baseOpts);
  }
  const updateStateGate = (status) => {
    const cur = readState(ctx.cwd);
    if (!cur)
      return;
    const ref = cur.gates.find((g2) => g2.id === args.gateId);
    if (!ref)
      return;
    const next = upsertGateRef(cur, {
      ...ref,
      status,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    writeState(ctx.cwd, next);
  };
  const cloudToken = (ctx.secretStore ?? createSecretStore()).get("okship_cloud");
  const isCloud = Boolean(stateRef?.cloud_url && cloudToken && !localInitial);
  while (Date.now() < deadline) {
    if (isCloud) {
      try {
        const res = await (ctx.fetchImpl ?? fetch)(`${getDefaultCloudUrl(ctx)}/api/v1/gates/${encodeURIComponent(args.gateId)}`, { headers: { authorization: `Bearer ${cloudToken}` } });
        if (res.ok) {
          const g2 = await res.json();
          if (g2.status === "approved") {
            updateStateGate("approved");
            emit(ctx, runId, "gate.resolved", { data: { gate_id: g2.id, status: "approved" } });
            return okEnvelope({ gate_id: g2.id, status: "approved", source: "cloud" }, {
              ...baseOpts,
              next: [{ cmd: "okship resume --json", why: "Resume the paused command.", auto: true }]
            });
          }
          if (g2.status === "denied") {
            updateStateGate("denied");
            return failedEnvelope("E_GATE_DENIED", "Gate denied by human.", baseOpts);
          }
          if (g2.status === "expired") {
            updateStateGate("expired");
            return failedEnvelope("E_GATE_EXPIRED", "Gate expired.", baseOpts);
          }
        }
      } catch {
      }
    } else {
      const rec = readLocalGateRecord(ctx.cwd, args.gateId);
      if (rec) {
        if (rec.status === "approved") {
          updateStateGate("approved");
          emit(ctx, runId, "gate.resolved", { data: { gate_id: rec.id, status: "approved" } });
          return okEnvelope({
            gate_id: rec.id,
            status: "approved",
            provider: rec.provider,
            source: "local",
            input_value: rec.input_value
          }, {
            ...baseOpts,
            next: [{ cmd: "okship resume --json", why: "Resume the paused command.", auto: true }]
          });
        }
        if (rec.status === "denied") {
          updateStateGate("denied");
          return failedEnvelope("E_GATE_DENIED", "Gate denied by human.", baseOpts);
        }
        if (rec.status === "expired" || Date.now() > Date.parse(rec.expires_at)) {
          updateStateGate("expired");
          return failedEnvelope("E_GATE_EXPIRED", "Gate expired.", baseOpts);
        }
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  const latestRec = readLocalGateRecord(ctx.cwd, args.gateId);
  const trulyExpired = latestRec ? Date.now() > Date.parse(latestRec.expires_at) : stateRef ? Date.now() > Date.parse(stateRef.expires_at) : false;
  if (trulyExpired) {
    updateStateGate("expired");
    return failedEnvelope("E_GATE_EXPIRED", `Gate ${args.gateId} expired.`, baseOpts);
  }
  return {
    envelope: {
      okship: "1",
      status: "in_progress",
      command: "wait",
      run_id: runId,
      data: {
        gate_id: args.gateId,
        status: "pending",
        still_open: true,
        url: latestRec?.url ?? stateRef?.url ?? stateRef?.cloud_url,
        message: `Still waiting after ${args.timeoutSeconds ?? 900}s; gate remains open.`
      },
      gate: null,
      next: [
        {
          cmd: `okship wait ${args.gateId} --json`,
          why: "Show the gate URL to the user and wait for them to confirm completion before polling again.",
          auto: false
        }
      ],
      warnings: [],
      error: null,
      meta: {
        duration_ms: Math.max(0, Date.now() - startedAt),
        cli_version: CLI_VERSION,
        dry_run: Boolean(ctx.dryRun)
      }
    },
    exitCode: EXIT_CODES.OK
  };
}
async function cmdResume(ctx) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "resume", runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope("E_PROJECT_NOT_INITIALIZED", "No .okship/state.json found.", baseOpts);
  }
  const pending = state.pending_resume;
  if (!pending) {
    return okEnvelope({ resumed: false, message: "Nothing to resume." }, {
      ...baseOpts,
      next: [{ cmd: "okship status --json", why: "Inspect current project status.", auto: true }]
    });
  }
  switch (pending.command) {
    case "deploy":
      return cmdDeploy(ctx, {
        prod: Boolean(pending.args.prod),
        skipGithub: Boolean(pending.args.skipGithub)
      });
    case "domain add":
      return cmdDomainAdd(ctx, { domain: String(pending.args.domain ?? "") });
    case "billing.setup":
      return cmdBillingSetup(ctx, {
        name: typeof pending.args.name === "string" ? pending.args.name : void 0,
        priceUsd: typeof pending.args.priceUsd === "number" ? pending.args.priceUsd : void 0,
        interval: pending.args.interval,
        domain: typeof pending.args.domain === "string" ? pending.args.domain : void 0
      });
    case "db.setup":
      return cmdDbSetup(ctx, {
        name: typeof pending.args.name === "string" ? pending.args.name : void 0,
        region: typeof pending.args.region === "string" ? pending.args.region : void 0
      });
    case "doctor":
      state.pending_resume = null;
      writeState(ctx.cwd, state);
      return cmdDoctor(ctx);
    default:
      state.pending_resume = null;
      writeState(ctx.cwd, state);
      return okEnvelope({ resumed: false, cleared: pending.command }, baseOpts);
  }
}
async function cmdStatus(ctx) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "status", runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope("E_PROJECT_NOT_INITIALIZED", "No .okship/state.json found.", baseOpts);
  }
  const latestAudit = readLatestAudit(ctx.cwd);
  const pendingGates = state.gates.filter((g2) => g2.status === "pending");
  return okEnvelope({
    project: state.project,
    brand: state.brand,
    template: state.template,
    steps: state.steps,
    resources: state.resources,
    pending_gates: pendingGates,
    latest_audit: latestAudit ? { score: latestAudit.score, grade: latestAudit.grade } : null,
    entitlement: FREE_ENTITLEMENT
  }, baseOpts);
}
async function cmdSchema(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "schema", runId, startedAt, dryRun: ctx.dryRun };
  const commands = args?.command ? COMMAND_SPECS.filter((c) => c.name === args.command) : COMMAND_SPECS;
  return okEnvelope({
    protocol_version: "1",
    commands,
    exit_codes: EXIT_CODE_TABLE,
    error_codes: ERROR_CODE_LIST,
    schemas: args?.command ? void 0 : buildAllJsonSchemas()
  }, baseOpts);
}
async function cmdExplain(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "explain", runId, startedAt, dryRun: ctx.dryRun };
  const code = args.code.trim();
  if (/^\d+$/.test(code)) {
    const num = Number(code);
    const entry = EXIT_CODE_TABLE.find((e) => e.code === num);
    if (!entry) {
      return failedEnvelope("E_INPUT_UNKNOWN_ERROR", `Unknown exit code: ${code}`, baseOpts);
    }
    return okEnvelope({ kind: "exit_code", ...entry }, baseOpts);
  }
  const def = getErrorDef(code);
  if (!def) {
    return failedEnvelope("E_INPUT_UNKNOWN_ERROR", `Unknown error code: ${code}`, baseOpts);
  }
  return okEnvelope({ kind: "error_code", ...def }, baseOpts);
}
async function cmdBilling(ctx) {
  const startedAt = Date.now();
  const runId = makeRunId();
  return okEnvelope({
    entitlement: FREE_ENTITLEMENT,
    beta: true,
    waitlist_url: `${getDefaultCloudUrl(ctx)}/pricing`,
    pricing_json_url: `${getDefaultCloudUrl(ctx)}/pricing.json`
  }, { command: "billing", runId, startedAt, dryRun: ctx.dryRun });
}
async function cmdBillingSetup(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "billing setup", runId, startedAt, dryRun: ctx.dryRun };
  const store = ctx.secretStore ?? createSecretStore();
  const state = readState(ctx.cwd);
  const name = args?.name ?? `${state?.brand ?? state?.project ?? "SaaS"} Pro`;
  const priceUsd = args?.priceUsd ?? 19;
  const interval = args?.interval ?? "month";
  const rawDomain = args?.domain ?? state?.resources.domain ?? "example.com";
  const domain = rawDomain.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  const webhookUrl = `https://${domain}/api/webhooks/billing`;
  const webhookEvents = [
    "checkout.session.completed",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "invoice.paid"
  ];
  if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
    return failedEnvelope("E_INPUT_INVALID_SLUG", "price-usd must be a positive number.", {
      ...baseOpts,
      fix: "Pass a valid amount such as --price-usd 19."
    });
  }
  if (ctx.dryRun) {
    return okEnvelope({
      provider: "stripe",
      planned_product: name,
      planned_price_usd: priceUsd,
      planned_interval: interval,
      planned_webhook_url: webhookUrl,
      planned_events: webhookEvents,
      planned_env_keys: ["STRIPE_SECRET_KEY", "STRIPE_PRICE_ID", "STRIPE_WEBHOOK_SECRET"]
    }, baseOpts);
  }
  const stripeKey = store.get("stripe");
  if (!stripeKey) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: "auth",
      provider: "stripe",
      title: "Connect your Stripe account",
      reason: "okship needs a restricted Stripe secret key (products, prices, webhook_endpoints write) to auto-configure billing. Stored in your OS keychain \u2014 never in AI chat.",
      risk: "medium",
      secretKey: "stripe",
      action: "connect.stripe"
    });
    if (state) {
      const nextState = upsertGateRef(state, {
        id: gate.id,
        type: gate.type,
        provider: gate.provider,
        status: "pending",
        action: "connect.stripe",
        url: gate.url,
        cloud_url: gate.cloud_url,
        expires_at: gate.expires_at,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      });
      nextState.pending_resume = {
        command: "billing.setup",
        args: { name, priceUsd, interval, domain }
      };
      nextState.last_run_id = runId;
      writeState(ctx.cwd, nextState);
    }
    emit(ctx, runId, "gate.opened", { step: "connect.stripe", data: { gate_id: gate.id, url: gate.url } });
    return needsHumanEnvelope(gate, baseOpts, { provider: "stripe", backend: store.backend() });
  }
  try {
    const stripe = createStripeAdapter(stripeKey, ctx.fetchImpl ?? fetch);
    const { product_id, price_id } = await stripe.createProductAndPrice({
      name,
      amountUsd: priceUsd,
      interval
    });
    const wh = await stripe.ensureWebhookEndpoint({
      url: webhookUrl,
      events: webhookEvents
    });
    const envUpdates = {
      STRIPE_SECRET_KEY: stripeKey,
      STRIPE_PRICE_ID: price_id
    };
    if (wh.secret) {
      envUpdates.STRIPE_WEBHOOK_SECRET = wh.secret;
    }
    const envKeysWritten = upsertEnvLocal(ctx.cwd, envUpdates, { overwrite: true });
    if (state) {
      state.steps["billing.setup"] = "done";
      state.pending_resume = null;
      state.last_run_id = runId;
      writeState(ctx.cwd, state);
    }
    const warnings = [];
    if (!wh.created) {
      warnings.push(`Stripe webhook endpoint for ${webhookUrl} already exists; existing STRIPE_WEBHOOK_SECRET was left unchanged.`);
    }
    return okEnvelope({
      provider: "stripe",
      product_id,
      price_id,
      webhook_endpoint_id: wh.id,
      webhook_url: wh.url,
      webhook_created: wh.created,
      env_keys_written: envKeysWritten
    }, {
      ...baseOpts,
      warnings,
      next: [
        {
          cmd: "okship billing simulate --json",
          why: "Verify your local /api/webhooks/billing route verifies HMAC and parses events.",
          auto: false
        }
      ]
    });
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 0;
    return failedEnvelope(status === 429 || status >= 500 ? "E_PROVIDER_UNAVAILABLE" : "E_PROVIDER_REJECTED", err.message, { ...baseOpts, provider_message: err.message });
  }
}
async function cmdBillingSimulate(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "billing simulate", runId, startedAt, dryRun: ctx.dryRun };
  const provider = (args?.provider ?? "stripe").toLowerCase();
  const eventType = args?.event ?? "checkout.session.completed";
  const url = args?.url ?? "http://127.0.0.1:3000/api/webhooks/billing";
  const email = args?.email ?? "founder@example.com";
  if (!["stripe", "lemonsqueezy", "paddle", "creem"].includes(provider)) {
    return failedEnvelope("E_INPUT_INVALID_SLUG", `Unsupported billing provider "${provider}".`, {
      ...baseOpts,
      fix: "Use stripe, lemonsqueezy, paddle, or creem."
    });
  }
  if (!isValidHttpUrl(url)) {
    return failedEnvelope("E_INPUT_INVALID_URL", `Invalid webhook URL "${url}".`, baseOpts);
  }
  const secretKeyName = provider === "stripe" ? "STRIPE_WEBHOOK_SECRET" : provider === "lemonsqueezy" ? "LEMONSQUEEZY_WEBHOOK_SECRET" : provider === "paddle" ? "PADDLE_WEBHOOK_SECRET" : "CREEM_WEBHOOK_SECRET";
  const envLocal = loadEnvFile(path7.join(ctx.cwd, ".env.local"));
  const secret = envLocal[secretKeyName] ?? process.env[secretKeyName];
  if (!secret) {
    return failedEnvelope("E_PRECONDITION_FAILED", `${secretKeyName} is not set in .env.local or process environment.`, {
      ...baseOpts,
      fix: `Add ${secretKeyName} to .env.local (or run okship billing setup --json for Stripe).`
    });
  }
  const suffix = crypto4.randomBytes(6).toString("hex");
  const eventId = `evt_sim_${suffix}`;
  const subId = `sub_sim_${suffix}`;
  const custId = `cus_sim_${suffix}`;
  const nowSec = Math.floor(Date.now() / 1e3);
  let payloadObj;
  if (provider === "stripe") {
    if (eventType === "customer.subscription.deleted") {
      payloadObj = {
        id: eventId,
        type: "customer.subscription.deleted",
        data: { object: { id: subId, customer: custId, status: "canceled", metadata: args?.userId ? { userId: args.userId } : {} } }
      };
    } else if (eventType === "invoice.paid") {
      payloadObj = {
        id: eventId,
        type: "invoice.paid",
        data: { object: { id: `in_sim_${suffix}`, customer: custId, customer_email: email, subscription: subId, amount_paid: 1900, currency: "usd" } }
      };
    } else {
      payloadObj = {
        id: eventId,
        type: "checkout.session.completed",
        data: {
          object: {
            id: `cs_sim_${suffix}`,
            subscription: subId,
            customer: custId,
            customer_email: email,
            client_reference_id: args?.userId,
            amount_total: 1900,
            currency: "usd",
            metadata: args?.userId ? { userId: args.userId } : {}
          }
        }
      };
    }
  } else if (provider === "lemonsqueezy") {
    const isCancel = eventType === "customer.subscription.deleted" || eventType === "subscription_cancelled";
    const isOrder = eventType === "invoice.paid" || eventType === "order_created";
    payloadObj = {
      meta: {
        event_name: isCancel ? "subscription_cancelled" : isOrder ? "order_created" : "subscription_created",
        webhook_id: eventId,
        custom_data: args?.userId ? { user_id: args.userId } : {}
      },
      data: {
        id: isOrder ? `ord_sim_${suffix}` : subId,
        type: isOrder ? "orders" : "subscriptions",
        attributes: isOrder ? {
          customer_id: custId,
          user_email: email,
          total: 1900,
          currency: "USD",
          status: "paid"
        } : {
          customer_id: custId,
          user_email: email,
          variant_id: "var_sim_pro",
          status: isCancel ? "cancelled" : "active",
          renews_at: new Date(Date.now() + 30 * 86400 * 1e3).toISOString()
        }
      }
    };
  } else if (provider === "paddle") {
    payloadObj = {
      event_id: eventId,
      event_type: eventType === "customer.subscription.deleted" ? "subscription.canceled" : "subscription.activated",
      data: {
        id: subId,
        customer_id: custId,
        status: eventType === "customer.subscription.deleted" ? "canceled" : "active",
        custom_data: args?.userId ? { userId: args.userId } : {}
      }
    };
  } else {
    payloadObj = {
      id: eventId,
      eventType: eventType === "customer.subscription.deleted" ? "subscription.canceled" : "checkout.completed",
      object: {
        id: subId,
        subscription: subId,
        customer: { id: custId, email },
        metadata: args?.userId ? { userId: args.userId } : {}
      }
    };
  }
  const rawBody = JSON.stringify(payloadObj);
  const headers = { "content-type": "application/json" };
  if (provider === "stripe") {
    const sig = crypto4.createHmac("sha256", secret).update(`${nowSec}.${rawBody}`).digest("hex");
    headers["stripe-signature"] = `t=${nowSec},v1=${sig}`;
  } else if (provider === "lemonsqueezy") {
    const sig = crypto4.createHmac("sha256", secret).update(rawBody).digest("hex");
    headers["x-signature"] = sig;
  } else if (provider === "paddle") {
    const sig = crypto4.createHmac("sha256", secret).update(`${nowSec}:${rawBody}`).digest("hex");
    headers["paddle-signature"] = `ts=${nowSec};h1=${sig}`;
  } else {
    const sig = crypto4.createHmac("sha256", secret).update(rawBody).digest("hex");
    headers["creem-signature"] = sig;
  }
  if (ctx.dryRun) {
    return okEnvelope({ url, provider, event_type: eventType, signed: true, dry_run: true }, baseOpts);
  }
  try {
    const fetchImpl = ctx.fetchImpl ?? fetch;
    const res = await fetchImpl(url, { method: "POST", headers, body: rawBody });
    const text = await res.text();
    let parsedResp = text;
    try {
      parsedResp = text ? JSON.parse(text) : null;
    } catch {
      parsedResp = text.slice(0, 500);
    }
    return okEnvelope({
      url,
      provider,
      event_type: eventType,
      http_status: res.status,
      ok: res.ok,
      response: parsedResp
    }, baseOpts);
  } catch (err) {
    return failedEnvelope("E_PROVIDER_UNAVAILABLE", `Failed to POST simulated webhook to ${url}: ${err.message}`, baseOpts);
  }
}
async function cmdDbSetup(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "db setup", runId, startedAt, dryRun: ctx.dryRun };
  const store = ctx.secretStore ?? createSecretStore();
  const state = readState(ctx.cwd);
  const name = args?.name ?? state?.project ?? path7.basename(ctx.cwd);
  if (ctx.dryRun) {
    return okEnvelope({
      provider: "neon",
      planned_project_name: name,
      planned_region: args?.region ?? "default",
      planned_env_keys: ["DATABASE_URL"]
    }, baseOpts);
  }
  const neonKey = store.get("neon");
  if (!neonKey) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: "auth",
      provider: "neon",
      title: "Connect your Neon Postgres account",
      reason: "okship needs a Neon API key to provision a database project and write DATABASE_URL into .env.local. Stored in your OS keychain \u2014 never in AI chat.",
      risk: "medium",
      secretKey: "neon",
      action: "connect.neon"
    });
    if (state) {
      const nextState = upsertGateRef(state, {
        id: gate.id,
        type: gate.type,
        provider: gate.provider,
        status: "pending",
        action: "connect.neon",
        url: gate.url,
        cloud_url: gate.cloud_url,
        expires_at: gate.expires_at,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      });
      nextState.pending_resume = {
        command: "db.setup",
        args: { name, region: args?.region }
      };
      nextState.last_run_id = runId;
      writeState(ctx.cwd, nextState);
    }
    emit(ctx, runId, "gate.opened", { step: "connect.neon", data: { gate_id: gate.id, url: gate.url } });
    return needsHumanEnvelope(gate, baseOpts, { provider: "neon", backend: store.backend() });
  }
  try {
    const neon = createNeonAdapter(neonKey, ctx.fetchImpl ?? fetch);
    const created = await neon.createProject({ name, regionId: args?.region });
    const envKeysWritten = upsertEnvLocal(ctx.cwd, { DATABASE_URL: created.database_url }, { overwrite: true });
    if (state) {
      state.steps["db.setup"] = "done";
      state.pending_resume = null;
      state.last_run_id = runId;
      writeState(ctx.cwd, state);
    }
    return okEnvelope({
      provider: "neon",
      project_id: created.project_id,
      name: created.name,
      env_keys_written: envKeysWritten
    }, {
      ...baseOpts,
      next: [
        {
          cmd: "npx drizzle-kit push",
          why: "Push Better Auth & billing Drizzle schema to Neon.",
          auto: false
        }
      ]
    });
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 0;
    return failedEnvelope(status === 429 || status >= 500 ? "E_PROVIDER_UNAVAILABLE" : "E_PROVIDER_REJECTED", err.message, { ...baseOpts, provider_message: err.message });
  }
}
async function cmdLogin(ctx, args) {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: "login", runId, startedAt, dryRun: ctx.dryRun };
  const cloudBase = getDefaultCloudUrl(ctx);
  const fetchImpl = ctx.fetchImpl ?? fetch;
  const store = ctx.secretStore ?? createSecretStore();
  if (args?.poll) {
    const timeoutMs = (args.timeoutSeconds ?? 300) * 1e3;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        const res = await fetchImpl(`${cloudBase}/api/v1/device/token`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ device_code: args.poll })
        });
        const data = await res.json();
        if (res.ok && data.access_token) {
          store.set("okship_cloud", data.access_token);
          store.set("okship_cloud_url", cloudBase);
          return okEnvelope({
            logged_in: true,
            cloud_url: cloudBase,
            device_id: data.device_id ?? null,
            backend: store.backend()
          }, {
            ...baseOpts,
            next: [{ cmd: "okship status --json", why: "Inspect connected project status.", auto: true }]
          });
        }
        if (data.error === "access_denied") {
          return failedEnvelope("E_GATE_DENIED", "Device authorization was denied.", baseOpts);
        }
        if (data.error === "expired_token") {
          return failedEnvelope("E_GATE_EXPIRED", "Device authorization code expired.", baseOpts);
        }
      } catch {
      }
      await new Promise((r) => setTimeout(r, 1e3));
    }
    return failedEnvelope("E_GATE_EXPIRED", "Timed out waiting for device authorization.", baseOpts);
  }
  try {
    const res = await fetchImpl(`${cloudBase}/api/v1/device/code`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ device_name: `${process.platform}-${process.arch}` })
    });
    if (!res.ok) {
      let msg = `Cloud login endpoint returned HTTP ${res.status}.`;
      try {
        const errBody = await res.json();
        if (errBody.message)
          msg = errBody.message;
      } catch {
      }
      return failedEnvelope("E_PROVIDER_UNAVAILABLE", msg, {
        ...baseOpts,
        fix: "Cloud approvals require OAuth to be enabled on okship cloud. Local gates (okship connect / okship deploy) work today without signing in."
      });
    }
    const data = await res.json();
    const gate = {
      id: data.device_code,
      type: "auth",
      provider: "okship_cloud",
      title: "Sign in to okship.vyrakit.com (optional phone approvals & receipts)",
      reason: `Enter code ${data.user_code} on okship.vyrakit.com to link this CLI device.`,
      risk: "low",
      status: "pending",
      cloud_url: data.verification_uri,
      user_code: data.user_code,
      expires_at: new Date(Date.now() + data.expires_in * 1e3).toISOString(),
      wait_cmd: `okship login --poll ${data.device_code} --json`,
      resume_cmd: "okship status --json",
      agent_instruction: "STOP and show verification_uri and user_code to the user verbatim FIRST. Wait for the user to reply before running wait_cmd \u2014 do NOT block on login --poll in the same turn. Do not ask for passwords or cookies."
    };
    return needsHumanEnvelope(gate, baseOpts, {
      user_code: data.user_code,
      verification_uri: data.verification_uri
    });
  } catch (err) {
    return failedEnvelope("E_PROVIDER_UNAVAILABLE", err.message, {
      ...baseOpts,
      retry_after_s: 15
    });
  }
}

// packages/mcp/dist/index.js
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z as z3 } from "zod";
function formatToolResult(envelope) {
  let summary = `[${envelope.status.toUpperCase()}] okship ${envelope.command}`;
  if (envelope.status === "needs_human" && envelope.gate) {
    summary += ` \u2014 ${envelope.gate.title}
STOP: Show Open URL verbatim to the user FIRST and end your turn before calling okship_gate_wait.
Open URL: ${envelope.gate.url ?? envelope.gate.cloud_url}
Instruction: ${envelope.gate.agent_instruction}
After user confirms: ${envelope.gate.wait_cmd}`;
  } else if (envelope.status === "failed" && envelope.error) {
    summary += ` \u2014 ${envelope.error.code}: ${envelope.error.message}
Fix: ${envelope.error.fix}`;
  } else if (envelope.data && typeof envelope.data.summary === "string") {
    summary += ` \u2014 ${envelope.data.summary}`;
  } else if (envelope.data && typeof envelope.data.url === "string") {
    summary += ` \u2014 ${envelope.data.url}`;
  }
  return {
    content: [{ type: "text", text: summary }],
    structuredContent: envelope,
    isError: envelope.status === "failed"
  };
}
function createLocalMcpServer(baseCtx) {
  const server = new McpServer({
    name: "okship",
    version: CLI_VERSION
  });
  const makeCtx = (cwd, dryRun) => ({
    ...baseCtx,
    cwd: cwd ?? baseCtx?.cwd ?? process.cwd(),
    dryRun: Boolean(dryRun ?? baseCtx?.dryRun),
    nonInteractive: true
  });
  server.registerTool("okship_init", {
    title: "Initialize okship project",
    description: "Scaffold a new audit-ready project (optionally with --stack saas or ai-saas) including AGENTS.md, SKILL.md, llms.txt, legal pages, and .okship/state.json.",
    inputSchema: {
      slug: z3.string(),
      brand: z3.string().optional(),
      domain: z3.string().optional(),
      template: z3.string().optional(),
      stack: z3.enum(["minimal", "saas", "ai-saas"]).optional(),
      theme: z3.enum(["obsidian", "alabaster", "terminal"]).optional(),
      provider: z3.enum(["stripe", "lemonsqueezy", "paddle", "creem"]).optional(),
      cwd: z3.string().optional(),
      dry_run: z3.boolean().optional()
    },
    annotations: { idempotentHint: true, destructiveHint: false }
  }, async (args) => {
    const { envelope } = await cmdInit(makeCtx(args.cwd, args.dry_run), {
      slug: args.slug,
      brand: args.brand,
      domain: args.domain,
      template: args.template,
      stack: args.stack,
      theme: args.theme,
      provider: args.provider
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_add", {
    title: "Add modular SaaS capability",
    description: "Idempotently add ui, db (Neon+Drizzle), auth (Better Auth + Magic Links), billing (Stripe/Lemon Squeezy/Paddle/Creem), email (Resend), blog (Markdown+RSS+OG), credits, ai (streaming), or admin. Free during beta.",
    inputSchema: {
      module: z3.enum(["ui", "db", "auth", "billing", "email", "blog", "credits", "ai", "admin"]),
      provider: z3.enum(["stripe", "lemonsqueezy", "paddle", "creem"]).optional(),
      theme: z3.enum(["obsidian", "alabaster", "terminal"]).optional(),
      force: z3.boolean().optional(),
      cwd: z3.string().optional(),
      dry_run: z3.boolean().optional()
    },
    annotations: { idempotentHint: true, destructiveHint: false }
  }, async (args) => {
    const { envelope } = await cmdAdd(makeCtx(args.cwd, args.dry_run), {
      module: args.module,
      provider: args.provider,
      theme: args.theme,
      force: args.force
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_doctor", {
    title: "Run environment doctor",
    description: "Check Node/git versions, credential presence (never values), and optional live health URL.",
    inputSchema: {
      url: z3.string().optional(),
      cwd: z3.string().optional()
    },
    annotations: { readOnlyHint: true, idempotentHint: true }
  }, async (args) => {
    const { envelope } = await cmdDoctor(makeCtx(args.cwd), { url: args.url });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_plan", {
    title: "Preview launch plan",
    description: "Preview deployment steps, external mutations, required human gates, and estimated cost ($0 in beta).",
    inputSchema: { cwd: z3.string().optional() },
    annotations: { readOnlyHint: true, idempotentHint: true }
  }, async (args) => {
    const { envelope } = await cmdPlan(makeCtx(args.cwd));
    return formatToolResult(envelope);
  });
  server.registerTool("okship_connect", {
    title: "Connect provider via human gate",
    description: "Open a localhost ephemeral form so the human can connect github, vercel, cloudflare, stripe, or neon without pasting tokens into chat.",
    inputSchema: {
      provider: z3.enum(["github", "vercel", "cloudflare", "stripe", "neon"]),
      cwd: z3.string().optional(),
      dry_run: z3.boolean().optional()
    },
    annotations: { openWorldHint: true, destructiveHint: false }
  }, async (args) => {
    const { envelope } = await cmdConnect(makeCtx(args.cwd, args.dry_run), {
      provider: args.provider
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_deploy", {
    title: "Deploy project to Vercel",
    description: "Idempotently create/reuse GitHub repo and Vercel project and deploy. First production deploy pauses at a human confirm gate.",
    inputSchema: {
      prod: z3.boolean().optional(),
      skip_github: z3.boolean().optional(),
      cwd: z3.string().optional(),
      dry_run: z3.boolean().optional()
    },
    annotations: { destructiveHint: false, idempotentHint: true, openWorldHint: true }
  }, async (args) => {
    const { envelope } = await cmdDeploy(makeCtx(args.cwd, args.dry_run), {
      prod: args.prod,
      skipGithub: args.skip_github
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_domain_add", {
    title: "Attach custom domain",
    description: "Attach a custom domain to Vercel and auto-configure Cloudflare DNS if connected, otherwise return exact DNS records.",
    inputSchema: {
      domain: z3.string(),
      cwd: z3.string().optional(),
      dry_run: z3.boolean().optional()
    },
    annotations: { openWorldHint: true, idempotentHint: true }
  }, async (args) => {
    const { envelope } = await cmdDomainAdd(makeCtx(args.cwd, args.dry_run), {
      domain: args.domain
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_audit", {
    title: "Run deterministic launch audit",
    description: "Audit security, SEO, AI discoverability (llms.txt, AI crawlers, JSON-LD, markdown negotiation), social cards, compliance, and performance.",
    inputSchema: {
      url: z3.string().optional(),
      min_score: z3.number().optional(),
      cwd: z3.string().optional()
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true }
  }, async (args) => {
    const { envelope } = await cmdAudit(makeCtx(args.cwd), {
      url: args.url,
      minScore: args.min_score
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_launch", {
    title: "Submit IndexNow and generate launch copy",
    description: "Submit key routes to IndexNow and return ready-to-post launch copy for X, Show HN, and directories.",
    inputSchema: {
      url: z3.string().optional(),
      cwd: z3.string().optional(),
      dry_run: z3.boolean().optional()
    },
    annotations: { openWorldHint: true }
  }, async (args) => {
    const { envelope } = await cmdLaunch(makeCtx(args.cwd, args.dry_run), {
      url: args.url
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_gate_wait", {
    title: "Wait for human gate resolution",
    description: "Block until the human approves, denies, or times out the given gate_id.",
    inputSchema: {
      gate_id: z3.string(),
      timeout_seconds: z3.number().int().positive().max(1800).optional(),
      cwd: z3.string().optional()
    },
    annotations: { readOnlyHint: true, idempotentHint: true }
  }, async (args) => {
    const { envelope } = await cmdWait(makeCtx(args.cwd), {
      gateId: args.gate_id,
      timeoutSeconds: args.timeout_seconds ?? 300
    });
    return formatToolResult(envelope);
  });
  server.registerTool("okship_status", {
    title: "Get okship project status",
    description: "Return current state, resources, pending gates, latest audit score, and plan entitlement.",
    inputSchema: { cwd: z3.string().optional() },
    annotations: { readOnlyHint: true, idempotentHint: true }
  }, async (args) => {
    const { envelope } = await cmdStatus(makeCtx(args.cwd));
    return formatToolResult(envelope);
  });
  server.registerResource("spec", "okship://spec", { title: "okship Protocol Spec", mimeType: "application/json" }, async () => ({
    contents: [
      {
        uri: "okship://spec",
        mimeType: "application/json",
        text: JSON.stringify({
          protocol_version: "1",
          commands: COMMAND_SPECS,
          exit_codes: EXIT_CODE_TABLE,
          error_codes: ERROR_CODE_LIST
        }, null, 2)
      }
    ]
  }));
  server.registerResource("state", "okship://state", { title: "Current Project State", mimeType: "application/json" }, async () => ({
    contents: [
      {
        uri: "okship://state",
        mimeType: "application/json",
        text: JSON.stringify(readState(baseCtx?.cwd ?? process.cwd()), null, 2)
      }
    ]
  }));
  server.registerResource("latest-audit", "okship://audit/latest", { title: "Latest Audit Report", mimeType: "application/json" }, async () => ({
    contents: [
      {
        uri: "okship://audit/latest",
        mimeType: "application/json",
        text: JSON.stringify(readLatestAudit(baseCtx?.cwd ?? process.cwd()), null, 2)
      }
    ]
  }));
  server.registerResource("error-code", new ResourceTemplate("okship://errors/{code}", { list: void 0 }), { title: "okship Error Code", mimeType: "application/json" }, async (uri, { code }) => {
    const def = getErrorDef(String(code));
    return {
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(def ?? { error: `Unknown error code: ${String(code)}` }, null, 2)
        }
      ]
    };
  });
  server.registerPrompt("ship-my-app", {
    title: "Ship a SaaS with okship",
    description: "Guide the agent through init, doctor, connect, deploy, audit, and launch while respecting human gates.",
    argsSchema: { slug: z3.string(), domain: z3.string().optional() }
  }, ({ slug, domain }) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: `Use okship tools to ship "${slug}"${domain ? ` on domain ${domain}` : ""}. Start with okship_init (dry_run=false), then okship_doctor and okship_plan. Whenever a tool returns status="needs_human", show the gate URL verbatim to the user, NEVER ask for secrets in chat, wait via okship_gate_wait, and resume.`
        }
      }
    ]
  }));
  server.registerPrompt("fix-audit", {
    title: "Fix audit issues",
    description: "Inspect failing okship audit checks and fix them until score >= 90.",
    argsSchema: { url: z3.string().optional() }
  }, ({ url }) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: `Run okship_audit${url ? ` on ${url}` : ""}. Review every check where pass=false, apply the concrete fix in the codebase, and re-run until score >= 90.`
        }
      }
    ]
  }));
  return server;
}
async function runStdioMcpServer(baseCtx) {
  const server = createLocalMcpServer(baseCtx);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

// packages/cli/src/index.ts
function shouldUseJson(opts) {
  if (opts.json) return true;
  if (process.env.OKSHIP_JSON === "1") return true;
  if (process.env.CI === "1" || process.env.CI === "true") return true;
  if (!process.stdout.isTTY) return true;
  return false;
}
function printHuman(envelope) {
  const badge = envelope.status === "ok" ? "OK" : envelope.status === "needs_human" ? "NEEDS_HUMAN" : envelope.status.toUpperCase();
  process.stdout.write(`[${badge}] okship ${envelope.command}
`);
  if (envelope.gate) {
    process.stdout.write(`  Title: ${envelope.gate.title}
`);
    process.stdout.write(`  Reason: ${envelope.gate.reason}
`);
    if (envelope.gate.url) process.stdout.write(`  URL: ${envelope.gate.url}
`);
    if (envelope.gate.cloud_url) process.stdout.write(`  Cloud URL: ${envelope.gate.cloud_url}
`);
    if (envelope.gate.user_code) process.stdout.write(`  Code: ${envelope.gate.user_code}
`);
    process.stdout.write(`  Next: ${envelope.gate.wait_cmd}
`);
  }
  if (envelope.error) {
    process.stdout.write(`  Error: ${envelope.error.code} \u2014 ${envelope.error.message}
`);
    process.stdout.write(`  Fix: ${envelope.error.fix}
`);
  }
  if (envelope.data && (envelope.status === "ok" || envelope.status === "in_progress")) {
    const d = envelope.data;
    if (typeof d.summary === "string") {
      process.stdout.write(`  ${d.summary}
`);
    } else if (typeof d.message === "string") {
      process.stdout.write(`  ${d.message}
`);
    } else if (typeof d.url === "string") {
      process.stdout.write(`  URL: ${d.url}
`);
    } else if (typeof d.target_dir === "string") {
      process.stdout.write(`  Project: ${d.target_dir}
`);
    }
    if (typeof d.title === "string" && typeof d.fix === "string") {
      process.stdout.write(`  ${d.title}
  Fix: ${d.fix}
`);
    }
    if (Array.isArray(d.files_written) && d.files_written.length) {
      process.stdout.write(`  Files written (${d.files_written.length}):
`);
      for (const f of d.files_written) process.stdout.write(`    - ${String(f)}
`);
    }
    if (Array.isArray(d.autofixed_files) && d.autofixed_files.length) {
      process.stdout.write(`  Auto-fixed (${d.autofixed_files.length}):
`);
      for (const f of d.autofixed_files) process.stdout.write(`    - ${String(f)}
`);
    }
    if (Array.isArray(d.human_actions) && d.human_actions.length) {
      process.stdout.write(`  Action required:
`);
      for (const a of d.human_actions) process.stdout.write(`    \u2022 ${String(a)}
`);
    }
  }
  for (const w of envelope.warnings) {
    process.stderr.write(`warn: ${w}
`);
  }
  if (envelope.next.length > 0 && !envelope.gate) {
    process.stdout.write(`  Next:
`);
    for (const n of envelope.next) {
      process.stdout.write(`    $ ${n.cmd}   # ${n.why}
`);
    }
  }
}
function buildCtx(opts) {
  return {
    cwd: opts.cwd ?? process.cwd(),
    dryRun: Boolean(opts.dryRun),
    yes: Boolean(opts.yes),
    nonInteractive: Boolean(opts.nonInteractive || !process.stdout.isTTY),
    openBrowser: !opts.nonInteractive && Boolean(process.stdout.isTTY),
    onEvent: opts.ndjson ? (evt) => {
      process.stdout.write(JSON.stringify(evt) + "\n");
    } : opts.verbose ? (evt) => {
      process.stderr.write(`[${evt.event}] ${evt.step ?? ""} ${evt.message ?? ""}
`);
    } : void 0
  };
}
async function writeAndExit(stream, text, code) {
  await new Promise((resolve) => {
    stream.write(text, () => resolve());
  });
  process.exit(code);
}
async function finish(outcome, opts) {
  if (opts.ndjson) {
    const line = JSON.stringify({
      event: "run.done",
      ts: (/* @__PURE__ */ new Date()).toISOString(),
      run_id: outcome.envelope.run_id,
      data: outcome.envelope
    }) + "\n";
    return writeAndExit(process.stdout, line, outcome.exitCode);
  }
  if (shouldUseJson(opts)) {
    const json = JSON.stringify(outcome.envelope, null, 2) + "\n";
    return writeAndExit(process.stdout, json, outcome.exitCode);
  }
  printHuman(outcome.envelope);
  process.exit(outcome.exitCode);
}
var program = new Command();
program.name("okship").description("Agent-native SaaS launch control plane. AI runs; humans approve.").version(CLI_VERSION).option("--json", "Force structured JSON envelope output").option("--ndjson", "Stream newline-delimited JSON progress events").option("--non-interactive", "Never prompt or auto-open a browser").option("--dry-run", "Preview changes without mutating external resources").option("--yes", "Skip risk=low confirmation gates only").option("--cwd <dir>", "Working directory override").option("--verbose", "Write diagnostics to stderr");
var g = () => program.opts();
program.command("init <slug>").description('Scaffold a new audit-ready project (or pass "." / --adopt for an existing app).').option("--template <name>", "Starter template (default: next-saas)", "next-saas").option("--brand <name>", "Human-readable brand name").option("--domain <domain>", "Intended production domain").option("--stack <preset>", "Preset stack: minimal | saas | ai-saas", "minimal").option("--theme <name>", "UI theme when using --stack: obsidian | alabaster | terminal", "obsidian").option("--provider <name>", "Billing provider when using --stack: stripe | lemonsqueezy | paddle | creem", "stripe").option("--adopt", "Adopt an existing project without overwriting source files").action(async (slug, cmdOpts) => {
  const opts = g();
  await finish(await cmdInit(buildCtx(opts), { slug, ...cmdOpts }), opts);
});
program.command("add <module>").description("Add modular SaaS capability (ui, db, auth, billing, email, blog, credits, ai, admin). Free during beta.").option("--provider <name>", "For billing: stripe | lemonsqueezy | paddle | creem", "stripe").option("--theme <name>", "For ui: obsidian | alabaster | terminal", "obsidian").option("--force", "Overwrite conflicting user files instead of creating .okship sidecar files").action(async (mod, cmdOpts) => {
  const opts = g();
  await finish(
    await cmdAdd(buildCtx(opts), {
      module: mod,
      provider: cmdOpts.provider,
      theme: cmdOpts.theme,
      force: cmdOpts.force
    }),
    opts
  );
});
program.command("doctor").description("Check runtime, workspace hygiene, credential presence, and live health.").option("--url <url>", "Optional live URL to health-check").action(async (cmdOpts) => {
  const opts = g();
  await finish(await cmdDoctor(buildCtx(opts), { url: cmdOpts.url }), opts);
});
program.command("plan").description("Preview steps, remote mutations, human gates, and estimated cost.").action(async () => {
  const opts = g();
  await finish(await cmdPlan(buildCtx(opts)), opts);
});
program.command("connect <provider>").description("Connect github, vercel, cloudflare, stripe, or neon via localhost ephemeral gate form.").option("--no-open", "Do not auto-open browser").action(async (provider, cmdOpts) => {
  const opts = g();
  const ctx = buildCtx(opts);
  if (cmdOpts.open === false) ctx.openBrowser = false;
  await finish(await cmdConnect(ctx, { provider }), opts);
});
program.command("deploy").description("Idempotently deploy to Vercel (and optionally create GitHub repo).").option("--prod", "Deploy to production").option("--skip-github", "Skip creating a GitHub repo").action(async (cmdOpts) => {
  const opts = g();
  await finish(await cmdDeploy(buildCtx(opts), { prod: cmdOpts.prod, skipGithub: cmdOpts.skipGithub }), opts);
});
var domainCmd = program.command("domain").description("Manage custom domains");
domainCmd.command("add <domain>").description("Attach a custom domain to Vercel and auto-configure Cloudflare DNS if connected.").action(async (domain) => {
  const opts = g();
  await finish(await cmdDomainAdd(buildCtx(opts), { domain }), opts);
});
program.command("audit").description("Run deterministic zero-LLM security, SEO, AI discovery, social, compliance, and perf checks.").option("--url <url>", "Public URL to audit").option("--min-score <n>", "Fail with exit 12 if score is below n", (v) => Number(v)).option("--fix", "Auto-create missing local SEO, AI discovery, and compliance files").option("--local", "Allow auditing localhost / private loopbacks (CLI only)").action(async (cmdOpts) => {
  const opts = g();
  await finish(await cmdAudit(buildCtx(opts), { url: cmdOpts.url, minScore: cmdOpts.minScore, fix: cmdOpts.fix, local: cmdOpts.local }), opts);
});
program.command("launch").description("Submit URLs to IndexNow and generate launch copy pack.").option("--url <url>", "Public base URL").action(async (cmdOpts) => {
  const opts = g();
  await finish(await cmdLaunch(buildCtx(opts), { url: cmdOpts.url }), opts);
});
program.command("gates").description("List recorded gates for this project.").action(async () => {
  const opts = g();
  await finish(await cmdGates(buildCtx(opts)), opts);
});
program.command("wait <gate_id>").description("Block until a human resolves the specified gate.").option("--timeout <seconds>", "Timeout in seconds", (v) => Number(v), 900).action(async (gateId, cmdOpts) => {
  const opts = g();
  await finish(await cmdWait(buildCtx(opts), { gateId, timeoutSeconds: cmdOpts.timeout }), opts);
});
program.command("resume").description("Resume the paused command stored in .okship/state.json.").action(async () => {
  const opts = g();
  await finish(await cmdResume(buildCtx(opts)), opts);
});
program.command("status").description("Show current project state, pending gates, and entitlements.").action(async () => {
  const opts = g();
  await finish(await cmdStatus(buildCtx(opts)), opts);
});
program.command("schema [command]").description("Self-describe commands, JSON Schemas, exit codes, and error registry.").action(async (command) => {
  const opts = g();
  await finish(await cmdSchema(buildCtx(opts), { command }), opts);
});
program.command("explain <code>").description("Explain an error code or exit code with concrete fix instructions.").action(async (code) => {
  const opts = g();
  await finish(await cmdExplain(buildCtx(opts), { code }), opts);
});
program.command("login").description("Optional RFC 8628 device sign-in to okship.vyrakit.com for phone approvals.").option("--cloud-url <url>", "Override okship cloud base URL").option("--poll <device_code>", "Poll an existing device authorization code until approved").option("--timeout <seconds>", "Polling timeout in seconds", (v) => Number(v), 300).action(async (cmdOpts) => {
  const opts = g();
  const ctx = buildCtx(opts);
  if (cmdOpts.cloudUrl) ctx.cloudUrl = cmdOpts.cloudUrl;
  await finish(await cmdLogin(ctx, { poll: cmdOpts.poll, timeoutSeconds: cmdOpts.timeout }), opts);
});
var dbCmd = program.command("db").description("Database provisioning commands");
dbCmd.command("setup").description("Provision a Neon Postgres project and write DATABASE_URL into .env.local.").option("--name <name>", "Neon project name").option("--region <region>", "Optional Neon region_id (e.g. aws-us-east-1)").action(async (cmdOpts) => {
  const opts = g();
  await finish(await cmdDbSetup(buildCtx(opts), { name: cmdOpts.name, region: cmdOpts.region }), opts);
});
var billingCmd = program.command("billing").description("Show plan status, auto-configure Stripe, or simulate HMAC webhooks.").action(async () => {
  const opts = g();
  await finish(await cmdBilling(buildCtx(opts)), opts);
});
billingCmd.command("setup").description("Create Stripe Product + Price + Webhook endpoint and write keys to .env.local.").option("--name <name>", 'Product name (defaults to "<Brand> Pro")').option("--price-usd <n>", "Price amount in USD", (v) => Number(v), 19).option("--interval <interval>", "month | year | one_time", "month").option("--domain <domain>", "Production domain for webhook URL").action(async (cmdOpts) => {
  const opts = g();
  await finish(
    await cmdBillingSetup(buildCtx(opts), {
      name: cmdOpts.name,
      priceUsd: cmdOpts.priceUsd,
      interval: cmdOpts.interval,
      domain: cmdOpts.domain
    }),
    opts
  );
});
billingCmd.command("simulate").description("Sign and POST a realistic HMAC-SHA256 webhook event to test your webhook endpoint.").option("--event <type>", "checkout.session.completed | customer.subscription.deleted | invoice.paid", "checkout.session.completed").option("--url <url>", "Target webhook URL", "http://127.0.0.1:3000/api/webhooks/billing").option("--email <email>", "Simulated customer email", "founder@example.com").option("--user-id <id>", "Optional userId metadata").option("--provider <name>", "stripe | lemonsqueezy | paddle | creem", "stripe").action(async (cmdOpts) => {
  const opts = g();
  await finish(
    await cmdBillingSimulate(buildCtx(opts), {
      event: cmdOpts.event,
      url: cmdOpts.url,
      email: cmdOpts.email,
      userId: cmdOpts.userId,
      provider: cmdOpts.provider
    }),
    opts
  );
});
program.command("mcp").description("Start okship as a stdio MCP server.").action(async () => {
  const opts = g();
  await runStdioMcpServer(buildCtx(opts));
});
program.parseAsync(process.argv).catch((err) => {
  process.stderr.write(`${err.message}
`);
  process.exit(1);
});
