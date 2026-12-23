/// <reference types="node" />
import * as fs from "node:fs";
import * as path from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type FailureClass =
  | "AUTH"
  | "OUTAGE"
  | "RATE_LIMIT"
  | "TOKEN_LIMIT"
  | "CONTEXT_OVERFLOW"
  | "TIMEOUT"
  | "EMPTY_RESPONSE"
  | "MALFORMED"
  | "CAPABILITY_GAP"
  | "LOW_QUALITY"
  | "BOUNDARY_BREACH"
  | "HALLUCINATION"
  | "INVALID_INPUT";

export type FailureKind = "retryable" | "compact_retry" | "poison_pill" | "unknown";

export interface AgentActivity {
  agentKey: string;
  taskId: string;
  startedAt: string;
  attemptStartedAt?: string;
  lastHeartbeat: string;
  attempts: number;
  status: "running" | "retrying" | "escalated" | "halted" | "completed";
  nextRetryAt?: string;
  lastFailureClass?: string;
  lastFailureAt?: string;
  lastError?: string;
  escalationReason?: string;
}

export interface HallucinationRecord {
  agentKey: string;
  taskId: string;
  detectedAt: string;
  violationType:
    | "invented_endpoint"
    | "invented_table"
    | "invented_field"
    | "invented_requirement"
    | "missing_artifact"
    | "scope_violation"
    | "self_assigned"
    | "boundary_breach";
  description: string;
  autoHalted: boolean;
}

export interface LoopRecord {
  agentKey: string;
  taskId: string;
  detectedAt: string;
  attemptCount: number;
  repeatedPattern: string;
  autoEscalated: boolean;
}

export interface GuardState {
  activities: Record<string, AgentActivity>;   // keyed by agentKey+taskId
  hallucinations: HallucinationRecord[];
  loops: LoopRecord[];
  escalationQueue: string[];                   // taskIds pending CEO review
  lastUpdated: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

// Canonical values live in ~/.config/opencode/config/org-structure.json ("resilience").
export const RETRY_POLICY = {
  maxRetries: 2,
  baseDelayMs: 2000,
  factor: 2,
  maxDelayMs: 30000,
  jitter: false,
} as const;
export const ATTEMPT_TIMEOUT_MS = 900_000;  // 15 min per attempt
export const HEARTBEAT_TIMEOUT_MS = 60_000; // 60s without heartbeat = zombie agent
export const LOOP_DETECTION_WINDOW_MS = 30_000; // 30s repeat window = suspected loop
export const MAX_ATTEMPTS_PER_TASK = RETRY_POLICY.maxRetries + 1;

export const RETRYABLE_FAILURE_CLASSES: FailureClass[] = ["OUTAGE", "RATE_LIMIT", "TIMEOUT", "EMPTY_RESPONSE"];
export const COMPACT_RETRY_FAILURE_CLASSES: FailureClass[] = ["TOKEN_LIMIT", "CONTEXT_OVERFLOW"];
export const POISON_PILL_CLASSES: FailureClass[] = [
  "AUTH", "MALFORMED", "CAPABILITY_GAP", "LOW_QUALITY",
  "BOUNDARY_BREACH", "HALLUCINATION", "INVALID_INPUT",
];

const FAILURE_ALIASES: Record<string, FailureClass | "SYSTEM_FAILURE"> = {
  RATE_LIMITED: "RATE_LIMIT",
  EMPTY: "EMPTY_RESPONSE",
  SYSTEM_FAILURE: "SYSTEM_FAILURE",
  SYSTEM_ERROR: "SYSTEM_FAILURE",
  POISON_PILL: "INVALID_INPUT",
  VALIDATION: "INVALID_INPUT",
  OVERFLOW: "CONTEXT_OVERFLOW",
};

export function normalizeFailureClass(value: string): string {
  const key = String(value || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  return FAILURE_ALIASES[key] ?? key;
}

export function classifyFailure(value: string): { className: string; kind: FailureKind; retryable: boolean } {
  const className = normalizeFailureClass(value);
  if (RETRYABLE_FAILURE_CLASSES.includes(className as FailureClass) || className === "SYSTEM_FAILURE") {
    return { className, kind: "retryable", retryable: true };
  }
  if (COMPACT_RETRY_FAILURE_CLASSES.includes(className as FailureClass)) {
    return { className, kind: "compact_retry", retryable: true };
  }
  if (POISON_PILL_CLASSES.includes(className as FailureClass)) {
    return { className, kind: "poison_pill", retryable: false };
  }
  return { className, kind: "unknown", retryable: false };
}

/** Delay after a failed attempt: base * factor^(attempt-1), capped at maxDelayMs. */
export function computeBackoffMs(attempt: number): number {
  const n = Math.max(1, Math.floor(Number(attempt) || 1));
  return Math.min(RETRY_POLICY.maxDelayMs, RETRY_POLICY.baseDelayMs * RETRY_POLICY.factor ** (n - 1));
}

/** Agent tier boundaries: who each agent is ALLOWED to receive tasks from */
export const ALLOWED_TASK_SOURCES: Record<string, string[]> = {
  "builder"               : ["__user__"],
  "cto"                   : ["builder"],
  "api-architect"         : ["builder","cto"],
  "product-manager"       : ["builder"],
  "tech-lead"             : ["builder"],
  "frontend-architect"    : ["tech-lead"],
  "be-senior-1"           : ["tech-lead"],
  "be-senior-2"           : ["tech-lead"],
  "fe-senior-1"           : ["tech-lead"],
  "fe-senior-2"           : ["tech-lead"],
  "auth-engineer"         : ["tech-lead"],
  "database-engineer"     : ["tech-lead"],
  "integration-engineer"  : ["tech-lead"],
  "async-engineer"        : ["tech-lead"],
  "performance-engineer"  : ["tech-lead"],
  "design-system-engineer": ["tech-lead"],
  "state-engineer"        : ["tech-lead"],
  "ui-ux-designer"        : ["tech-lead"],
  "qa-engineer"           : ["builder"],
  "e2e-tester"            : ["qa-engineer"],
  "perf-tester"           : ["qa-engineer"],
  "security-engineer"     : ["builder"],
  "devops-engineer"       : ["builder"],
  "cicd-engineer"         : ["devops-engineer"],
  "observability-engineer": ["devops-engineer"],
  "sre-engineer"          : ["devops-engineer"],
  "cost-engineer"         : ["devops-engineer"],
  "release-manager"       : ["builder"],
  "code-reviewer"         : ["builder"],
  "documentation-writer"  : ["tech-lead"],
  "data-engineer"         : ["tech-lead"],
  "compliance-engineer"   : ["security-engineer"],
  "context-bootstrap"     : ["builder"],
  "speech-agent"          : ["builder","cto","tech-lead","qa-engineer","security-engineer","devops-engineer"],
};

/** Agents that are FORBIDDEN from performing global repository analysis */
export const GLOBAL_SCAN_FORBIDDEN: string[] = [
  "auth-engineer", "integration-engineer", "async-engineer", "data-engineer",
  "design-system-engineer", "state-engineer", "ui-ux-designer",
  "perf-tester", "observability-engineer", "documentation-writer",
  "cost-engineer", "compliance-engineer",
];

/** Agents that MUST NOT write production code */
export const CODE_WRITE_FORBIDDEN: string[] = [
  "builder", "cto", "api-architect",
  "product-manager", "tech-lead",
  "security-engineer", "devops-engineer", "qa-engineer",
  "code-reviewer", "release-manager",
];

// ─────────────────────────────────────────────────────────────────────────────
// OrchestrationGuard
// ─────────────────────────────────────────────────────────────────────────────

export interface FailureOutcome {
  recorded: boolean;
  className: string;
  kind: FailureKind;
  retryable: boolean;
  retryScheduled: boolean;
  escalated: boolean;
  attempts: number;
  status: AgentActivity["status"] | "none";
  nextRetryAt?: string;
  delayMs?: number;
  reason: string;
}

export class OrchestrationGuard {
  private guardPath: string;
  private rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = rootDir;
    this.guardPath = path.join(rootDir, ".tmp", "memory", "guard-state.json");
  }

  // ── Persistence ────────────────────────────────────────────────────────────

  private load(): GuardState {
    if (fs.existsSync(this.guardPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.guardPath, "utf-8")) as Partial<GuardState>;
        return {
          activities: parsed.activities ?? {},
          hallucinations: parsed.hallucinations ?? [],
          loops: parsed.loops ?? [],
          escalationQueue: parsed.escalationQueue ?? [],
          lastUpdated: parsed.lastUpdated ?? new Date().toISOString(),
        };
      } catch {
        // Preserve the damaged file for diagnosis instead of overwriting it silently.
        try {
          fs.renameSync(this.guardPath, `${this.guardPath}.corrupt-${Date.now()}`);
        } catch { /* best-effort quarantine */ }
      }
    }
    return {
      activities: {},
      hallucinations: [],
      loops: [],
      escalationQueue: [],
      lastUpdated: new Date().toISOString(),
    };
  }

  private save(state: GuardState): void {
    const dir = path.dirname(this.guardPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    state.lastUpdated = new Date().toISOString();
    const payload = JSON.stringify(state, null, 2);
    const tmpPath = `${this.guardPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, payload, "utf-8");
    try {
      fs.renameSync(tmpPath, this.guardPath);
    } catch {
      // Windows may refuse rename over an existing file; fall back to copy, then clean up.
      fs.copyFileSync(tmpPath, this.guardPath);
      try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
    }
  }

  // ── Activity Tracking ──────────────────────────────────────────────────────

  /**
   * Register an agent starting a task.
   * Enforces chain-of-command, duplicate ownership, retry backoff and retry budget.
   */
  public registerStart(
    agentKey: string,
    taskId: string,
    requestedBy: string
  ): { allowed: boolean; reason?: string } {
    const allowedSources = ALLOWED_TASK_SOURCES[agentKey] ?? [];
    const selfAssigned = agentKey === requestedBy;
    const sourceAllowed = !selfAssigned && (allowedSources.includes("*") || allowedSources.includes(requestedBy));
    if (!sourceAllowed) {
      const reason = selfAssigned
        ? `CHAIN-OF-COMMAND VIOLATION: ${agentKey} self-assigned task ${taskId}. Agents cannot assign work to themselves.`
        : `CHAIN-OF-COMMAND VIOLATION: ${agentKey} received task from ${requestedBy}. ` +
          `Allowed sources: [${allowedSources.join(", ")}]. ` +
          `Task must be re-routed through the correct management channel.`;
      this.recordHallucination({
        agentKey,
        taskId,
        violationType: "self_assigned",
        description: reason,
      });
      return { allowed: false, reason };
    }

    const state = this.load();
    const key = `${agentKey}::${taskId}`;
    const existing = state.activities[key];
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    let attempts = 1;
    let startedAt = nowIso;

    if (existing && existing.status !== "completed") {
      startedAt = existing.startedAt ?? nowIso;

      if (existing.status === "running") {
        const elapsed = now - new Date(existing.lastHeartbeat).getTime();
        if (elapsed < HEARTBEAT_TIMEOUT_MS) {
          return {
            allowed: false,
            reason: `DUPLICATE ASSIGNMENT: ${agentKey} is already running task ${taskId}. ` +
              `Elapsed: ${Math.round(elapsed / 1000)}s. Prevent parallel ownership conflict.`,
          };
        }
        const outcome = this.applyFailure(
          state, existing, "TIMEOUT",
          `No heartbeat for ${Math.round(elapsed / 1000)}s before retry.`, now
        );
        this.save(state);
        return {
          allowed: false,
          reason: `ZOMBIE_RECOVERED: ${agentKey} lost heartbeat on task ${taskId}. ` +
            `${outcome.retryScheduled ? `Retry scheduled in ${outcome.delayMs}ms (attempt ${existing.attempts + 1}/${MAX_ATTEMPTS_PER_TASK}).` : "Retry budget exhausted; task escalated."}`,
        };
      }

      if (existing.status === "escalated" || existing.status === "halted") {
        return {
          allowed: false,
          reason: `TASK_ESCALATED: ${agentKey} task ${taskId} is ${existing.status}. ` +
            `Resolve the failure input and run \`guard clear ${taskId}\` before re-dispatch.`,
        };
      }

      if (existing.status === "retrying") {
        const retryAt = existing.nextRetryAt ? new Date(existing.nextRetryAt).getTime() : 0;
        if (retryAt > now) {
          return {
            allowed: false,
            reason: `RETRY_BACKOFF: wait ${retryAt - now}ms before attempt ` +
              `${existing.attempts + 1}/${MAX_ATTEMPTS_PER_TASK} for ${agentKey} on ${taskId}. ` +
              `Last failure: ${existing.lastFailureClass ?? "UNKNOWN"}.`,
          };
        }
      }

      attempts = existing.attempts + 1;
    }

    if (attempts > MAX_ATTEMPTS_PER_TASK) {
      const reason = `RETRY BUDGET EXCEEDED: ${agentKey} has attempted task ${taskId} ` +
        `${attempts - 1} times (maxRetries=${RETRY_POLICY.maxRetries}). Task escalated to CEO (builder) for reassignment.`;
      if (existing) {
        existing.status = "escalated";
        existing.escalationReason = reason;
        existing.nextRetryAt = undefined;
      }
      this.addToEscalationQueue(state, taskId, reason);
      this.save(state);
      return { allowed: false, reason };
    }

    state.activities[key] = {
      agentKey,
      taskId,
      startedAt,
      attemptStartedAt: nowIso,
      lastHeartbeat: nowIso,
      attempts,
      status: "running",
      ...(existing?.lastFailureClass
        ? {
            lastFailureClass: existing.lastFailureClass,
            lastFailureAt: existing.lastFailureAt,
            lastError: existing.lastError,
          }
        : {}),
    };
    this.save(state);
    return { allowed: true };
  }

  /**
   * Record an attempt failure. Retryable/system failures get exponential backoff
   * up to the retry budget; poison-pill and unknown failures escalate immediately.
   */
  public recordFailure(
    agentKey: string,
    taskId: string,
    failureClass: string,
    message = ""
  ): FailureOutcome {
    const state = this.load();
    const activity = state.activities[`${agentKey}::${taskId}`];
    if (!activity) {
      const info = classifyFailure(failureClass);
      return {
        recorded: false,
        className: info.className,
        kind: info.kind,
        retryable: info.retryable,
        retryScheduled: false,
        escalated: false,
        attempts: 0,
        status: "none",
        reason: `NO_ACTIVE_ACTIVITY: register ${agentKey} on task ${taskId} before recording a failure.`,
      };
    }
    const outcome = this.applyFailure(state, activity, failureClass, message, Date.now());
    this.save(state);
    return outcome;
  }

  private applyFailure(
    state: GuardState,
    activity: AgentActivity,
    failureClass: string,
    message: string,
    now: number
  ): FailureOutcome {
    const info = classifyFailure(failureClass);
    const nowIso = new Date(now).toISOString();
    const compactNote = info.kind === "compact_retry"
      ? " [recover: compact/reload scoped context before retry]"
      : "";
    const errorText = `${message || "no detail"}${compactNote}`.slice(0, 500);

    activity.lastFailureClass = info.className;
    activity.lastFailureAt = nowIso;
    activity.lastError = errorText;

    if (info.kind === "poison_pill" || info.kind === "unknown") {
      const label = info.kind === "unknown" ? "UNKNOWN_FAILURE" : "POISON_PILL";
      activity.status = "escalated";
      activity.nextRetryAt = undefined;
      activity.escalationReason = `${label}[${info.className}]: ${errorText}`;
      this.addToEscalationQueue(state, activity.taskId,
        `${activity.agentKey} on ${activity.taskId}: ${activity.escalationReason}`);
      return {
        recorded: true,
        className: info.className,
        kind: info.kind,
        retryable: false,
        retryScheduled: false,
        escalated: true,
        attempts: activity.attempts,
        status: activity.status,
        reason: `POISON PILL blocked: ${info.className} is not retried unchanged; escalated to manager/CEO.`,
      };
    }

    const retryBudgetLeft = activity.attempts < MAX_ATTEMPTS_PER_TASK;
    if (retryBudgetLeft) {
      const delayMs = computeBackoffMs(activity.attempts);
      activity.status = "retrying";
      activity.nextRetryAt = new Date(now + delayMs).toISOString();
      activity.escalationReason = undefined;
      return {
        recorded: true,
        className: info.className,
        kind: info.kind,
        retryable: true,
        retryScheduled: true,
        escalated: false,
        attempts: activity.attempts,
        status: activity.status,
        nextRetryAt: activity.nextRetryAt,
        delayMs,
        reason: `Retry scheduled after ${delayMs}ms (attempt ${activity.attempts + 1}/${MAX_ATTEMPTS_PER_TASK})${compactNote}.`,
      };
    }

    activity.status = "escalated";
    activity.nextRetryAt = undefined;
    activity.escalationReason = `RETRY_EXHAUSTED[${info.className}] after ${activity.attempts} attempts: ${errorText}`;
    this.addToEscalationQueue(state, activity.taskId,
      `${activity.agentKey} on ${activity.taskId}: ${activity.escalationReason}`);
    return {
      recorded: true,
      className: info.className,
      kind: info.kind,
      retryable: true,
      retryScheduled: false,
      escalated: true,
      attempts: activity.attempts,
      status: activity.status,
      reason: `Retry budget exhausted after ${activity.attempts} attempts; escalated to manager/CEO.`,
    };
  }

  /** Heartbeat — call periodically to signal the agent is still making progress */
  public heartbeat(agentKey: string, taskId: string): void {
    const state = this.load();
    const key = `${agentKey}::${taskId}`;
    const activity = state.activities[key];
    if (activity) {
      const nowIso = new Date().toISOString();
      activity.lastHeartbeat = nowIso;
      if (!activity.attemptStartedAt) activity.attemptStartedAt = nowIso;
      this.save(state);
    }
  }

  /** Mark an agent's task as completed */
  public registerComplete(agentKey: string, taskId: string): void {
    const state = this.load();
    const key = `${agentKey}::${taskId}`;
    if (state.activities[key]) {
      state.activities[key].status = "completed";
      state.activities[key].nextRetryAt = undefined;
      state.activities[key].escalationReason = undefined;
      this.save(state);
    }
  }

  // ── Loop Detection ─────────────────────────────────────────────────────────

  /**
   * Submit a snapshot of what the agent is currently doing.
   * If the same pattern repeats within the detection window, a loop is declared.
   */
  public checkLoop(
    agentKey: string,
    taskId: string,
    currentPattern: string
  ): { loopDetected: boolean; reason?: string } {
    const state = this.load();
    const recent = state.loops.filter(
      (l) =>
        l.agentKey === agentKey &&
        l.taskId === taskId &&
        Date.now() - new Date(l.detectedAt).getTime() < LOOP_DETECTION_WINDOW_MS
    );

    if (recent.some((l) => l.repeatedPattern === currentPattern)) {
      const record: LoopRecord = {
        agentKey,
        taskId,
        detectedAt: new Date().toISOString(),
        attemptCount: (recent[0]?.attemptCount ?? 1) + 1,
        repeatedPattern: currentPattern,
        autoEscalated: true,
      };
      state.loops.push(record);
      const active = state.activities[`${agentKey}::${taskId}`];
      if (active) {
        active.status = "escalated";
        active.lastFailureClass = "LOOP_DETECTED";
        active.lastFailureAt = new Date().toISOString();
        active.lastError = `Repeated action "${currentPattern}" within ${LOOP_DETECTION_WINDOW_MS / 1000}s.`;
        active.nextRetryAt = undefined;
        active.escalationReason = `LOOP_DETECTED: ${active.lastError}`;
      }
      this.addToEscalationQueue(state, taskId,
        `LOOP detected: ${agentKey} repeated pattern "${currentPattern}" on task ${taskId}.`);
      this.save(state);
      return {
        loopDetected: true,
        reason: `AGENT LOOP DETECTED: ${agentKey} is repeating action "${currentPattern}" ` +
          `on task ${taskId} without state change. Auto-escalated to CEO.`,
      };
    }

    // Not a loop yet — record the pattern
    state.loops.push({
      agentKey,
      taskId,
      detectedAt: new Date().toISOString(),
      attemptCount: 1,
      repeatedPattern: currentPattern,
      autoEscalated: false,
    });
    // Keep only last 100 loop records to avoid unbounded growth
    if (state.loops.length > 100) state.loops = state.loops.slice(-100);
    this.save(state);
    return { loopDetected: false };
  }

  // ── Hallucination Detection ────────────────────────────────────────────────

  /**
   * Validate an agent's proposed action against known scope and artifacts.
   * Returns a list of violations (empty = clean).
   */
  public validateAction(params: {
    agentKey: string;
    taskId: string;
    /** Files the agent claims to have read as context */
    contextFiles: string[];
    /** Files the agent proposes to modify */
    targetFiles: string[];
    /** Artifacts the agent claims exist and is consuming */
    consumedArtifacts: string[];
  }): { violations: string[] } {
    const violations: string[] = [];
    const { agentKey, taskId, targetFiles, consumedArtifacts } = params;

    // 1. Global scan detection for specialist agents
    if (GLOBAL_SCAN_FORBIDDEN.includes(agentKey)) {
      const suspiciousContext = params.contextFiles.filter(
        (f) =>
          f.includes("/**") ||
          f === "." ||
          f === "/" ||
          f.split("/").length <= 1
      );
      if (suspiciousContext.length > 0) {
        violations.push(
          `SCOPE VIOLATION: ${agentKey} attempted global repository context: [${suspiciousContext.join(", ")}]. ` +
          `Specialists must work with scoped file paths only.`
        );
      }
    }

    // 2. Production code write for forbidden executives/managers
    if (CODE_WRITE_FORBIDDEN.includes(agentKey) && targetFiles.length > 0) {
      const codeFiles = targetFiles.filter(
        (f) =>
          f.match(/\.(ts|tsx|js|jsx|php|py|go|rb|java|cs|rs)$/) &&
          !f.includes(".md") &&
          !f.includes(".json") &&
          !f.includes("config")
      );
      if (codeFiles.length > 0) {
        violations.push(
          `BOUNDARY BREACH: ${agentKey} (Executive/Manager) attempted to write production code: [${codeFiles.join(", ")}]. ` +
          `This role must delegate implementation to engineers.`
        );
      }
    }

    // 3. Missing artifact consumption
    consumedArtifacts.forEach((artifact) => {
      const resolved = path.isAbsolute(artifact) ? artifact : path.resolve(this.rootDir, artifact);
      if (!fs.existsSync(resolved) && !fs.existsSync(artifact)) {
        violations.push(
          `HALLUCINATION RISK: ${agentKey} references artifact "${artifact}" which does NOT exist on disk. ` +
          `Do NOT invent or assume artifact content. Stop and escalate.`
        );
      }
    });

    // 4. Record all violations
    violations.forEach((v) => {
      this.recordHallucination({
        agentKey,
        taskId,
        violationType: "scope_violation",
        description: v,
      });
    });

    if (violations.length > 0) {
      this.recordFailure(agentKey, taskId, "BOUNDARY_BREACH", violations.join(" | "));
    }

    return { violations };
  }

  // ── Zombie Agent Scan ──────────────────────────────────────────────────────

  /**
   * Scan all running activities. An agent is a zombie when its heartbeat is older
   * than HEARTBEAT_TIMEOUT_MS or the current attempt exceeded ATTEMPT_TIMEOUT_MS.
   * The failure is recorded as TIMEOUT: retry with backoff if budget remains, else escalate.
   * Returns affected agent keys.
   */
  public scanZombies(): string[] {
    const state = this.load();
    const affected: string[] = [];
    const now = Date.now();

    for (const [, activity] of Object.entries(state.activities)) {
      if (activity.status !== "running") continue;
      const heartbeatAge = now - new Date(activity.lastHeartbeat).getTime();
      const attemptStart = activity.attemptStartedAt
        ? new Date(activity.attemptStartedAt).getTime()
        : new Date(activity.startedAt).getTime();
      const attemptAge = now - attemptStart;

      if (heartbeatAge > HEARTBEAT_TIMEOUT_MS || attemptAge > ATTEMPT_TIMEOUT_MS) {
        const message = heartbeatAge > HEARTBEAT_TIMEOUT_MS
          ? `No heartbeat for ${Math.round(heartbeatAge / 1000)}s. Agent presumed deadlocked.`
          : `Attempt exceeded timeout (${Math.round(attemptAge / 1000)}s > ${ATTEMPT_TIMEOUT_MS / 1000}s).`;
        this.applyFailure(state, activity, "TIMEOUT", message, now);
        affected.push(activity.agentKey);
      }
    }

    if (affected.length > 0) this.save(state);
    return affected;
  }

  // ── Escalation Queue ───────────────────────────────────────────────────────

  public getEscalationQueue(): { taskId: string; reason: string }[] {
    const state = this.load();
    return state.escalationQueue.map((entry) => {
      const [taskId, ...reasonParts] = entry.split("::");
      return { taskId, reason: reasonParts.join("::") };
    });
  }

  public clearEscalation(taskId: string): void {
    const state = this.load();
    state.escalationQueue = state.escalationQueue.filter(
      (e) => e !== taskId && !e.startsWith(`${taskId}::`)
    );
    // Explicit human/CEO intervention resets the retry budget for the task.
    const nowIso = new Date().toISOString();
    for (const activity of Object.values(state.activities)) {
      if (activity.taskId !== taskId) continue;
      if (activity.status !== "escalated" && activity.status !== "halted") continue;
      activity.status = "retrying";
      activity.attempts = 0;
      activity.nextRetryAt = nowIso;
      activity.escalationReason = undefined;
    }
    this.save(state);
  }

  // ── Reporting ──────────────────────────────────────────────────────────────

  public report(): void {
    const state = this.load();
    const activities = Object.values(state.activities);
    const running = activities.filter((a) => a.status === "running");
    const retrying = activities.filter((a) => a.status === "retrying");
    const halted = activities.filter((a) => a.status === "halted");
    const escalated = activities.filter((a) => a.status === "escalated");

    console.log("\n=== OrchestrationGuard Report ===\n");
    console.log(`Active agents  : ${running.length}`);
    console.log(`Retrying agents: ${retrying.length}`);
    console.log(`Halted agents  : ${halted.length}`);
    console.log(`Escalated tasks: ${escalated.length}`);
    console.log(`Hallucinations : ${state.hallucinations.length}`);
    console.log(`Loop records   : ${state.loops.filter((l) => l.autoEscalated).length} auto-escalated`);
    console.log(`Escalation Q   : ${state.escalationQueue.length} pending CEO review\n`);

    if (retrying.length > 0) {
      console.log("--- Retrying Agents ---");
      retrying.forEach((a) => console.log(
        `  • [${a.agentKey}] ${a.taskId} attempts=${a.attempts}/${MAX_ATTEMPTS_PER_TASK} ` +
        `nextRetryAt=${a.nextRetryAt ?? "now"} lastFailure=${a.lastFailureClass ?? "UNKNOWN"}`
      ));
    }

    if (state.escalationQueue.length > 0) {
      console.log("--- Escalation Queue ---");
      state.escalationQueue.forEach((e) => console.log(`  • ${e}`));
    }

    if (state.hallucinations.length > 0) {
      console.log("\n--- Recent Hallucination Violations ---");
      state.hallucinations.slice(-5).forEach((h) =>
        console.log(`  [${h.agentKey}] ${h.violationType}: ${h.description.slice(0, 120)}`)
      );
    }
  }

  // ── Internal Helpers ───────────────────────────────────────────────────────

  private recordHallucination(params: {
    agentKey: string;
    taskId: string;
    violationType: HallucinationRecord["violationType"];
    description: string;
    autoHalted?: boolean;
  }): void {
    const state = this.load();
    state.hallucinations.push({
      ...params,
      detectedAt: new Date().toISOString(),
      autoHalted: params.autoHalted ?? true,
    });
    // Keep last 200 records
    if (state.hallucinations.length > 200) {
      state.hallucinations = state.hallucinations.slice(-200);
    }
    this.save(state);
  }

  private addToEscalationQueue(
    state: GuardState,
    taskId: string,
    reason: string
  ): void {
    const entry = `${taskId}::${reason}`;
    if (!state.escalationQueue.includes(entry)) {
      state.escalationQueue.push(entry);
    }
  }
}
