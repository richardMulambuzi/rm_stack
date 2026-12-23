import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

// Reads ~/.config/opencode/model-routing.json + model-health.json and applies
// per-agent and default model selections via V2 agent/model transforms.
//
// Config-defined agents must omit "model" so this transform is the source of truth.

type Health = { ok?: boolean; ms?: number; ts?: number }
type Routing = {
  settings?: { cooldown_ms?: number; health_file?: string; top_level_chain?: string; small_model_chain?: string }
  chains?: Record<string, string[]>
  agents?: Record<string, { chain?: string }>
}
type ModelRef = { providerID: string; id: string }

const ROUTING_FILE = join(homedir(), ".config", "opencode", "model-routing.json")

function readJson(file: string): any | null {
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null
  } catch {
    return null
  }
}

function firstHealthy(chain: string[] | undefined, health: Record<string, Health>, cooldownMs: number): string | undefined {
  if (!chain || chain.length === 0) return undefined
  const now = Date.now()
  for (const model of chain) {
    const entry = health[model]
    const tsMs = entry?.ts !== undefined && entry.ts < 1e12 ? entry.ts * 1000 : entry?.ts
    if (entry && entry.ok === false && typeof tsMs === "number" && now - tsMs < cooldownMs) continue
    return model
  }
  return chain[0]
}

function parseModel(ref: string | undefined): ModelRef | undefined {
  if (!ref) return undefined
  const slash = ref.indexOf("/")
  if (slash <= 0 || slash === ref.length - 1) return undefined
  return { providerID: ref.slice(0, slash), id: ref.slice(slash + 1) }
}

export default {
  id: "model-fabric",
  async setup(ctx: any) {
    try {
      const routing: Routing = readJson(ROUTING_FILE) || {}
      const cooldownMs = routing.settings?.cooldown_ms ?? 600000
      const healthFile = (routing.settings?.health_file || "~/.config/opencode/model-health.json").replace(/^~/, homedir())
      const health: Record<string, Health> = readJson(healthFile) || {}
      const pick = (chainId?: string) => firstHealthy(routing.chains?.[chainId || ""], health, cooldownMs)
      const main = parseModel(pick(routing.settings?.top_level_chain))
      const light = parseModel(pick(routing.settings?.small_model_chain))

      const agentModels = new Map<string, ModelRef>()
      for (const [name, spec] of Object.entries(routing.agents || {})) {
        if (!spec?.chain) continue
        const model = parseModel(pick(spec.chain))
        if (model) agentModels.set(name, model)
      }

      await ctx.agent.transform((editor: any) => {
        for (const [name, model] of agentModels) {
          editor.update(name, (agent: any) => {
            agent.model = model
          })
        }
        if (light) {
          editor.update("title", (agent: any) => {
            agent.model = light
          })
        }
        console.log("[model-fabric] routed " + agentModels.size + " agent(s); main=" + (main ? main.providerID + "/" + main.id : "(static)"))
      })

      if (main) {
        await ctx.model.transform((editor: any) => {
          editor.default.set(main.providerID, main.id)
        })
      }
    } catch (err) {
      console.log("[model-fabric] routing skipped: " + (err instanceof Error ? err.message : String(err)))
    }
  },
}
