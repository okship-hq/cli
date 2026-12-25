// packages/core/src/gate-daemon.ts
import fs4 from "fs";

// packages/core/src/local-gate.ts
import { spawn } from "child_process";
import crypto2 from "crypto";
import fs3 from "fs";
import http from "http";
import path3 from "path";
import { fileURLToPath } from "url";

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

// packages/protocol/dist/helpers.js
import crypto from "crypto";

// packages/protocol/dist/openapi.js
import { z as z2 } from "zod";

// packages/core/src/secrets.ts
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
    if (!fs.existsSync(filePath)) return {};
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
        if (fromEnv) return fromEnv;
        try {
          const out = execFileSync(
            "security",
            ["find-generic-password", "-s", SERVICE_NAME, "-a", k, "-w"],
            { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
          ).trim();
          return out || void 0;
        } catch {
          return void 0;
        }
      },
      set: (k, v) => {
        execFileSync(
          "security",
          ["add-generic-password", "-U", "-s", SERVICE_NAME, "-a", k, "-w", v],
          { stdio: "ignore" }
        );
      },
      delete: (k) => {
        try {
          execFileSync(
            "security",
            ["delete-generic-password", "-s", SERVICE_NAME, "-a", k],
            { stdio: "ignore" }
          );
        } catch {
        }
      },
      has: (k) => {
        if (process.env[ENV_MAP[k]]) return true;
        try {
          execFileSync(
            "security",
            ["find-generic-password", "-s", SERVICE_NAME, "-a", k],
            { stdio: "ignore" }
          );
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
        if (fromEnv) return fromEnv;
        try {
          const out = execFileSync(
            "secret-tool",
            ["lookup", "service", SERVICE_NAME, "account", k],
            { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
          ).trim();
          return out || void 0;
        } catch {
          return void 0;
        }
      },
      set: (k, v) => {
        execFileSync(
          "secret-tool",
          ["store", `--label=okship:${k}`, "service", SERVICE_NAME, "account", k],
          { input: v, stdio: ["pipe", "ignore", "ignore"] }
        );
      },
      delete: (k) => {
        try {
          execFileSync(
            "secret-tool",
            ["clear", "service", SERVICE_NAME, "account", k],
            { stdio: "ignore" }
          );
        } catch {
        }
      },
      has: (k) => {
        if (process.env[ENV_MAP[k]]) return true;
        try {
          const out = execFileSync(
            "secret-tool",
            ["lookup", "service", SERVICE_NAME, "account", k],
            { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
          ).trim();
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

// packages/core/src/state.ts
import fs2 from "fs";
import path2 from "path";
var STATE_DIR = ".okship";
var LOCAL_GATES_DIR = "local-gates";
function getLocalGatesDir(cwd2) {
  return path2.join(cwd2, STATE_DIR, LOCAL_GATES_DIR);
}

// packages/core/src/local-gate.ts
function escapeHtml(s) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function tokenHelpFor(provider) {
  switch (provider) {
    case "vercel":
      return {
        url: "https://vercel.com/account/tokens",
        help: "Create a scoped Vercel Access Token and paste it below. It goes straight into your OS keychain \u2014 never into AI chat."
      };
    case "github":
      return {
        url: "https://github.com/settings/personal-access-tokens/new",
        help: "Create a fine-grained GitHub token with Repository Contents & Administration (read/write). It goes straight into your OS keychain."
      };
    case "cloudflare":
      return {
        url: "https://dash.cloudflare.com/profile/api-tokens",
        help: "Create a Cloudflare API Token with Zone:DNS:Edit permission. It goes straight into your OS keychain."
      };
    default:
      return {
        url: "https://okship.vyrakit.com/docs/connect",
        help: "Paste the scoped API token below. It goes straight into your OS keychain."
      };
  }
}
function renderGatePage(spec2, errorMsg) {
  const badgeColor = spec2.risk === "high" ? "#ef4444" : spec2.risk === "medium" ? "#f59e0b" : "#10b981";
  const errHtml = errorMsg ? `<div style="margin:12px 0;padding:10px 12px;border:1px solid #ef4444;border-radius:8px;color:#fecaca;background:#2a1215;font-size:13px">${escapeHtml(errorMsg)}</div>` : "";
  let bodyForm = "";
  if (spec2.type === "auth") {
    const info = {
      url: spec2.token_url ?? tokenHelpFor(spec2.provider).url,
      help: spec2.token_help ?? tokenHelpFor(spec2.provider).help
    };
    bodyForm = `
      <p style="color:#a1a1aa;font-size:14px;line-height:1.6;margin:12px 0">${escapeHtml(info.help)}</p>
      <a href="${escapeHtml(info.url)}" target="_blank" rel="noopener noreferrer"
         style="display:inline-block;margin:4px 0 18px;color:#f59e0b;font-size:13px;text-decoration:underline">
        Open ${escapeHtml(spec2.provider)} token settings \u2197
      </a>
      <form method="POST" action="/g/${escapeHtml(spec2.id)}/submit?k=${escapeHtml(spec2.capability)}">
        <input type="hidden" name="csrf" value="${escapeHtml(spec2.csrf)}" />
        <label style="display:block;font-size:12px;color:#a1a1aa;margin-bottom:6px;text-transform:uppercase;letter-spacing:.08em">
          ${escapeHtml(spec2.provider)} API Token (stored locally in keychain)
        </label>
        <input name="token" type="password" required autocomplete="off" autofocus
               placeholder="Paste token here"
               style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:8px;border:1px solid #27272a;background:#09090b;color:#f4f4f5;font-family:ui-monospace,monospace;font-size:14px;margin-bottom:16px" />
        <div style="display:flex;gap:10px">
          <button name="decision" value="approved" type="submit"
                  style="flex:1;padding:11px 16px;border:0;border-radius:8px;background:#10b981;color:#052e16;font-weight:600;cursor:pointer;font-size:14px">
            Save to Keychain &amp; Continue
          </button>
          <button name="decision" value="denied" type="submit" formnovalidate
                  style="padding:11px 16px;border:1px solid #3f3f46;border-radius:8px;background:transparent;color:#d4d4d8;cursor:pointer;font-size:14px">
            Deny
          </button>
        </div>
      </form>`;
  } else if (spec2.type === "input") {
    bodyForm = `
      <form method="POST" action="/g/${escapeHtml(spec2.id)}/submit?k=${escapeHtml(spec2.capability)}">
        <input type="hidden" name="csrf" value="${escapeHtml(spec2.csrf)}" />
        <label style="display:block;font-size:12px;color:#a1a1aa;margin-bottom:6px;text-transform:uppercase;letter-spacing:.08em">
          ${escapeHtml(spec2.input_label ?? "Value")}
        </label>
        <input name="value" type="text" required autofocus
               style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:8px;border:1px solid #27272a;background:#09090b;color:#f4f4f5;font-family:ui-monospace,monospace;font-size:14px;margin-bottom:16px" />
        <div style="display:flex;gap:10px">
          <button name="decision" value="approved" type="submit"
                  style="flex:1;padding:11px 16px;border:0;border-radius:8px;background:#10b981;color:#052e16;font-weight:600;cursor:pointer;font-size:14px">
            Submit &amp; Continue
          </button>
          <button name="decision" value="denied" type="submit" formnovalidate
                  style="padding:11px 16px;border:1px solid #3f3f46;border-radius:8px;background:transparent;color:#d4d4d8;cursor:pointer;font-size:14px">
            Cancel
          </button>
        </div>
      </form>`;
  } else {
    bodyForm = `
      <form method="POST" action="/g/${escapeHtml(spec2.id)}/submit?k=${escapeHtml(spec2.capability)}" style="margin-top:20px">
        <input type="hidden" name="csrf" value="${escapeHtml(spec2.csrf)}" />
        <div style="display:flex;gap:10px">
          <button name="decision" value="approved" type="submit"
                  style="flex:1;padding:11px 16px;border:0;border-radius:8px;background:#10b981;color:#052e16;font-weight:600;cursor:pointer;font-size:14px">
            Approve &amp; Continue
          </button>
          <button name="decision" value="denied" type="submit"
                  style="padding:11px 16px;border:1px solid #3f3f46;border-radius:8px;background:transparent;color:#d4d4d8;cursor:pointer;font-size:14px">
            Deny
          </button>
        </div>
      </form>`;
  }
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>okship gate \xB7 ${escapeHtml(spec2.title)}</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0d10;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:20px">
  <main style="width:100%;max-width:480px;background:#111419;border:1px solid #23272f;border-radius:14px;padding:28px;box-shadow:0 24px 60px rgba(0,0,0,.45)">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
      <span style="font-family:ui-monospace,monospace;font-size:13px;color:#f59e0b;letter-spacing:.06em">\u25CF NEEDS_HUMAN</span>
      <span style="font-family:ui-monospace,monospace;font-size:11px;padding:3px 8px;border-radius:99px;border:1px solid ${badgeColor};color:${badgeColor};text-transform:uppercase">${escapeHtml(spec2.risk)} risk</span>
    </div>
    <h1 style="margin:0 0 8px;font-size:20px;font-weight:600">${escapeHtml(spec2.title)}</h1>
    <p style="margin:0 0 12px;color:#a1a1aa;font-size:14px;line-height:1.5">${escapeHtml(spec2.reason)}</p>
    <div style="font-family:ui-monospace,monospace;font-size:12px;color:#71717a;background:#0b0d10;border:1px solid #1f232b;border-radius:8px;padding:8px 10px;margin-bottom:12px">
      gate: ${escapeHtml(spec2.id)} \xB7 provider: ${escapeHtml(spec2.provider)} \xB7 local-only
    </div>
    ${errHtml}
    ${bodyForm}
    <p style="margin:18px 0 0;font-size:11px;color:#52525b;text-align:center">
      This page runs strictly on 127.0.0.1 and expires at ${escapeHtml(spec2.expires_at)}.
    </p>
  </main>
</body>
</html>`;
}
function renderResolvedPage(status, title) {
  const color = status === "approved" ? "#10b981" : "#ef4444";
  const label = status === "approved" ? "APPROVED \xB7 AGENT RESUMING" : "DENIED \xB7 AGENT STOPPED";
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>okship \xB7 ${escapeHtml(label)}</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0d10;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:20px">
  <main style="width:100%;max-width:440px;background:#111419;border:1px solid #23272f;border-radius:14px;padding:32px;text-align:center">
    <div style="font-family:ui-monospace,monospace;font-size:13px;color:${color};letter-spacing:.08em;margin-bottom:12px">\u25CF ${escapeHtml(label)}</div>
    <h1 style="margin:0 0 10px;font-size:20px">${escapeHtml(title)}</h1>
    <p style="color:#a1a1aa;font-size:14px;line-height:1.5;margin:0">You can close this tab and return to your AI agent.</p>
  </main>
</body>
</html>`;
}
function parseFormBody(raw) {
  const params = new URLSearchParams(raw);
  const out = {};
  for (const [k, v] of params.entries()) out[k] = v;
  return out;
}
function writeLocalGateRecord(cwd2, record) {
  const dir = getLocalGatesDir(cwd2);
  fs3.mkdirSync(dir, { recursive: true, mode: 448 });
  const filePath = path3.join(dir, `${record.id}.json`);
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs3.writeFileSync(tmp, JSON.stringify(record, null, 2) + "\n", { mode: 384 });
  fs3.renameSync(tmp, filePath);
  return filePath;
}
function startInProcessGateServer(opts) {
  const store = opts.secretStore ?? createSecretStore();
  let resolveDone;
  const resolved = new Promise((r) => {
    resolveDone = r;
  });
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
    const providedCap = reqUrl.searchParams.get("k") ?? "";
    const isExpired = Date.now() > Date.parse(opts.spec.expires_at);
    const capBuf = Buffer.from(providedCap);
    const expectedBuf = Buffer.from(opts.spec.capability);
    const capOk = capBuf.length === expectedBuf.length && crypto2.timingSafeEqual(capBuf, expectedBuf);
    if (isExpired) {
      res.writeHead(410, { "content-type": "text/plain" });
      res.end("Gate expired.");
      return;
    }
    if (req.method === "GET" && reqUrl.pathname === `/g/${opts.spec.id}`) {
      if (!capOk) {
        res.writeHead(403, { "content-type": "text/plain" });
        res.end("Invalid gate capability token.");
        return;
      }
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-frame-options": "DENY"
      });
      res.end(renderGatePage(opts.spec));
      return;
    }
    if (req.method === "POST" && reqUrl.pathname === `/g/${opts.spec.id}/submit`) {
      if (!capOk) {
        res.writeHead(403, { "content-type": "text/plain" });
        res.end("Invalid gate capability token.");
        return;
      }
      let raw = "";
      req.on("data", (chunk) => {
        raw += chunk;
        if (raw.length > 64e3) req.destroy();
      });
      req.on("end", () => {
        const form = parseFormBody(raw);
        if (form.csrf !== opts.spec.csrf) {
          res.writeHead(403, { "content-type": "text/plain" });
          res.end("Invalid CSRF token.");
          return;
        }
        const decision = form.decision === "approved" ? "approved" : "denied";
        let inputValue;
        if (decision === "approved" && opts.spec.type === "auth") {
          const token = (form.token ?? "").trim();
          if (token.length < 8) {
            res.writeHead(400, { "content-type": "text/html; charset=utf-8" });
            res.end(renderGatePage(opts.spec, "Token looks too short. Please paste a valid API token."));
            return;
          }
          const secretKey = opts.spec.secret_key ?? opts.spec.provider;
          store.set(secretKey, token);
        }
        if (decision === "approved" && opts.spec.type === "input") {
          inputValue = (form.value ?? "").trim();
          if (!inputValue) {
            res.writeHead(400, { "content-type": "text/html; charset=utf-8" });
            res.end(renderGatePage(opts.spec, "Please enter a value before submitting."));
            return;
          }
        }
        const addr = server.address();
        const port = typeof addr === "object" && addr ? addr.port : 0;
        const record = {
          id: opts.spec.id,
          type: opts.spec.type,
          provider: opts.spec.provider,
          title: opts.spec.title,
          reason: opts.spec.reason,
          risk: opts.spec.risk,
          status: decision,
          url: `http://127.0.0.1:${port}/g/${opts.spec.id}?k=${opts.spec.capability}`,
          port,
          expires_at: opts.spec.expires_at,
          resolved_at: (/* @__PURE__ */ new Date()).toISOString(),
          input_value: inputValue,
          action: opts.spec.action,
          metadata: opts.spec.metadata
        };
        writeLocalGateRecord(opts.cwd, record);
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store"
        });
        res.end(renderResolvedPage(decision, opts.spec.title));
        resolveDone(record);
        if (opts.autoClose !== false) {
          setTimeout(() => server.close(), 150);
        }
      });
      return;
    }
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found");
  });
  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        reject(new Error("Failed to bind local gate server"));
        return;
      }
      const url = `http://127.0.0.1:${addr.port}/g/${opts.spec.id}?k=${opts.spec.capability}`;
      resolve({ server, port: addr.port, url, resolved });
    });
  });
}

// packages/core/src/gate-daemon.ts
var [, , cwd, specPath] = process.argv;
if (!cwd || !specPath || !fs4.existsSync(specPath)) {
  process.exit(1);
}
var spec = JSON.parse(fs4.readFileSync(specPath, "utf8"));
var ttlMs = Math.max(1e3, Date.parse(spec.expires_at) - Date.now());
startInProcessGateServer({ cwd, spec, autoClose: true }).then(({ server, port, url, resolved }) => {
  writeLocalGateRecord(cwd, {
    id: spec.id,
    type: spec.type,
    provider: spec.provider,
    title: spec.title,
    reason: spec.reason,
    risk: spec.risk,
    status: "pending",
    url,
    port,
    pid: process.pid,
    expires_at: spec.expires_at,
    action: spec.action,
    metadata: spec.metadata
  });
  try {
    fs4.unlinkSync(specPath);
  } catch {
  }
  const timer = setTimeout(() => {
    writeLocalGateRecord(cwd, {
      id: spec.id,
      type: spec.type,
      provider: spec.provider,
      title: spec.title,
      reason: spec.reason,
      risk: spec.risk,
      status: "expired",
      url,
      port,
      expires_at: spec.expires_at,
      resolved_at: (/* @__PURE__ */ new Date()).toISOString(),
      action: spec.action,
      metadata: spec.metadata
    });
    server.close(() => process.exit(0));
  }, ttlMs);
  resolved.then(() => {
    clearTimeout(timer);
    setTimeout(() => process.exit(0), 250);
  });
}).catch(() => {
  process.exit(1);
});
