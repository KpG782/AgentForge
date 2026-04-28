# AGENTFORGE — AI ASSISTANT BRIEFING (STACK.md)

> Paste this entire file at the start of every Cursor / Claude / ChatGPT coding session.
> This is the single source of truth for architecture decisions, stack choices, and coding rules.
> Do not deviate from these decisions without explicit instruction from Ken.

---

## 1. WHAT THIS PROJECT IS

**AgentForge** — a meta-agent platform. It takes a plain English description and produces a fully deployed AI agent on Vercel using parallel specialist agents, MCP servers, durable workflows, and multi-platform notifications.

**Hackathon**: Zero to Agent · Vercel Community · Apr 24–May 4, 2026
**Builder**: Ken Patrick Garcia · AI Full-Stack Engineer · Manila, Philippines
**Submission deadline**: May 3, 2026

**One-liner**: "Every builder generates apps. AgentForge generates agents."

---

## 2. MONOREPO STRUCTURE — MEMORIZE THIS

This is a **Turborepo monorepo**. Always respect package boundaries.

```
agentforge/
├── apps/
│   ├── web/                          # Next.js 15 web app
│   └── cli/                          # @agentforge/cli terminal tool
├── packages/
│   ├── core/                         # @agentforge/core — ALL agent logic lives here
│   └── sdk/                          # @agentforge/sdk — public npm wrapper
├── turbo.json
└── package.json
```

### Critical rule: build order
**Always build `packages/core` first.** `apps/web` and `apps/cli` and `packages/sdk` are consumers. Never put agent logic in `apps/web`. If it belongs to agent orchestration, it goes in `packages/core`.

---

## 3. PACKAGE RESPONSIBILITIES

### `packages/core` — @agentforge/core
The brain. Contains every agent. Exported and consumed by all three surfaces.

```
packages/core/src/
├── orchestrator.ts       # Entry point. Parses spec, sequences pipeline.
├── agents/
│   ├── research.ts       # ResearchAgent — Haiku + SerpApi MCP
│   ├── scaffold.ts       # ScaffoldAgent — Sonnet + code generation
│   ├── ui.ts             # UIAgent — v0 API call (no LLM)
│   ├── deploy.ts         # DeployAgent — Vercel WDK trigger (no LLM)
│   └── notify.ts         # NotifyAgent — ChatSDK Slack/Discord (no LLM)
├── types.ts              # AgentSpec, BuildResult, AgentConfig, RunEvent
└── index.ts              # Public exports only
```

**What to export from index.ts:**
```typescript
export { runAgentForge } from './orchestrator'
export { AgentForgeConfig, AgentSpec, BuildResult, RunEvent } from './types'
```

### `packages/sdk` — @agentforge/sdk
Thin TypeScript class wrapping core. Clean public API for npm consumers.

```typescript
// packages/sdk/src/client.ts
import { runAgentForge } from '@agentforge/core'

export class AgentForge {
  constructor(private config: AgentForgeConfig) {}
  async build(spec: AgentSpec): Promise<BuildResult> {
    return runAgentForge(spec, this.config)
  }
}
```

### `apps/web` — Next.js 15
Consumes `@agentforge/core`. API route streams progress. v0-generated UI.

```
apps/web/app/
├── page.tsx                   # UI shell (generate with v0)
└── api/
    ├── chat/route.ts          # Streams RunEvents from core to frontend
    └── workflow/route.ts      # WDK durable workflow endpoint
```

### `apps/cli` — @agentforge/cli
Consumes `@agentforge/core`. Commander.js commands + Ink for terminal UI.

```
apps/cli/
├── bin/agentforge.ts          # Commander.js entry
├── commands/
│   ├── build.ts               # agentforge build "..."
│   ├── list.ts                # agentforge list
│   └── inspect.ts             # agentforge inspect <name>
└── ui/
    └── BuildLog.tsx           # Ink component — mirrors web BuildLog
```

---

## 4. AGENT ARCHITECTURE — PARALLEL SPECIALISTS

### The pipeline (critical — follow this exactly)

```
User spec
   │
   ▼
OrchestratorAgent (Haiku)
   │
   ├── PARALLEL ──────────────────────────────┐
   │                                          │
   ▼                                          ▼
ResearchAgent                          ScaffoldAgent
Haiku + SerpApi MCP                    Sonnet (ToolLoopAgent)
Finds tools/APIs                       Generates full codebase
Returns: ToolReport JSON               Returns: ScaffoldResult
   │                                          │
   └──────────────── MERGE ───────────────────┘
                        │
                        ▼
                    UIAgent
                    v0 API (not an LLM call)
                    Returns: UIResult { code, previewUrl }
                        │
                        ▼
                    DeployAgent
                    Vercel WDK (not an LLM call)
                    Returns: DeployResult { liveUrl, claimUrl }
                        │
                        ▼
                    NotifyAgent
                    ChatSDK webhook (not an LLM call)
                    Returns: NotifyResult { sent, channel }
```

### Cost model per run
| Agent | Model | Estimated cost |
|---|---|---|
| Orchestrator | Haiku | ~$0.01 |
| Research | Haiku | ~$0.01 |
| Scaffold | Sonnet | ~$0.05 |
| UI | v0 API | $0 LLM |
| Deploy | WDK | $0 LLM |
| Notify | webhook | $0 LLM |
| **Total** | | **~$0.07** |

Never use Sonnet except in ScaffoldAgent. Use Haiku for all routing/research.

---

## 5. KEY TYPES — USE THESE EVERYWHERE

```typescript
// packages/core/src/types.ts

export interface AgentForgeConfig {
  anthropicKey: string
  serpApiKey: string
  vercelToken: string
  vercelTeamId?: string
  slackBotToken?: string
  slackChannelId?: string
  discordWebhookUrl?: string
}

export interface AgentSpec {
  description: string           // plain English agent description
  deploy?: boolean              // default: true
  notify?: {
    slack?: string              // channel ID
    discord?: string            // webhook URL
  }
  output?: string               // local path for --no-deploy mode
}

export interface BuildResult {
  liveUrl?: string              // https://xyz.vercel.app
  claimUrl?: string             // https://vercel.com/claim/...
  code: string                  // generated scaffold code
  uiCode: string                // generated UI code from v0
  agents: string[]              // list of sub-agents created
  cost: CostBreakdown
  duration: number              // ms
}

export interface RunEvent {
  step: 'research' | 'scaffold' | 'ui' | 'deploy' | 'notify' | 'complete' | 'error'
  status: 'running' | 'done' | 'failed'
  message: string
  data?: unknown
  timestamp: number
}

export interface CostBreakdown {
  orchestrator: number
  research: number
  scaffold: number
  total: number
}
```

---

## 6. VERCEL AI SDK 6 — EXACT PATTERNS TO USE

### ScaffoldAgent — use ToolLoopAgent
```typescript
import { ToolLoopAgent } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'

// packages/core/src/agents/scaffold.ts
export const scaffoldAgent = new ToolLoopAgent({
  model: anthropic('claude-sonnet-4-20250514'),
  system: `You are a specialist agent that generates complete Next.js 15 + Vercel AI SDK agent codebases.
Given a spec and a ToolReport, generate production-ready TypeScript code.
Always use App Router. Always use Vercel AI SDK streamText. Always use Zod for tool params.`,
  tools: { /* code generation tools */ },
  maxSteps: 10,
})
```

### OrchestratorAgent — use generateText with Haiku
```typescript
import { generateText } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'

const { text } = await generateText({
  model: anthropic('claude-haiku-4-5-20251001'),
  system: 'You are an orchestrator. Parse the spec and output a JSON pipeline plan.',
  prompt: spec.description,
})
```

### Web API route — stream RunEvents
```typescript
// apps/web/app/api/chat/route.ts
import { runAgentForge } from '@agentforge/core'

export async function POST(req: Request) {
  const { spec } = await req.json()
  const config = getConfigFromEnv()

  const stream = new ReadableStream({
    async start(controller) {
      for await (const event of runAgentForge(spec, config)) {
        controller.enqueue(new TextEncoder().encode(
          `data: ${JSON.stringify(event)}\n\n`
        ))
        if (event.step === 'complete' || event.step === 'error') {
          controller.close()
        }
      }
    }
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream' }
  })
}
```

### Make runAgentForge an async generator
```typescript
// packages/core/src/orchestrator.ts
export async function* runAgentForge(
  spec: AgentSpec,
  config: AgentForgeConfig
): AsyncGenerator<RunEvent> {
  yield { step: 'research', status: 'running', message: 'Researching tools...', timestamp: Date.now() }

  const [toolReport] = await Promise.all([
    runResearchAgent(spec, config),
    // scaffold runs in parallel — but yield its events separately
  ])

  yield { step: 'research', status: 'done', message: 'Research complete', data: toolReport, timestamp: Date.now() }

  // ... continue pipeline
}
```

---

## 7. MCP INTEGRATION PATTERNS

### SerpApi MCP — ResearchAgent
```typescript
// packages/core/src/agents/research.ts
import { experimental_createMCPClient } from 'ai'

export async function runResearchAgent(spec: AgentSpec, config: AgentForgeConfig) {
  const mcpClient = await experimental_createMCPClient({
    transport: {
      type: 'sse',
      url: 'https://serpapi.com/mcp', // verify this URL
    }
  })

  const tools = await mcpClient.tools()

  const { text } = await generateText({
    model: anthropic('claude-haiku-4-5-20251001'),
    tools,
    system: 'Find the best APIs and tools for building this agent. Return structured JSON.',
    prompt: spec.description,
  })

  await mcpClient.close()
  return JSON.parse(text)
}
```

### Vercel MCP — DeployAgent
```typescript
// packages/core/src/agents/deploy.ts
// Vercel MCP via npx @vercel/sdk mcp start
// Use Vercel SDK directly if MCP not available:
import { Vercel } from '@vercel/sdk'

const vercel = new Vercel({ bearerToken: config.vercelToken })
```

---

## 8. WDK DURABLE WORKFLOW

```typescript
// apps/web/app/api/workflow/route.ts
// WDK handles the long-running deploy pipeline
// Never put deploy logic in a regular API route — it will timeout

// Pattern: web route triggers WDK, WDK calls DeployAgent from core
export const workflow = {
  id: 'deploy-agent',
  handler: async (payload: { spec: AgentSpec; scaffoldResult: ScaffoldResult }) => {
    const config = getConfigFromEnv()
    const deployResult = await runDeployAgent(payload.scaffoldResult, config)
    const notifyResult = await runNotifyAgent(deployResult, payload.spec, config)
    return { deployResult, notifyResult }
  }
}
```

---

## 9. CLI — COMMANDER.JS + INK

```typescript
// apps/cli/bin/agentforge.ts
#!/usr/bin/env node
import { Command } from 'commander'
import { render } from 'ink'
import React from 'react'
import { BuildLogApp } from '../ui/BuildLog'
import { runAgentForge } from '@agentforge/core'

const program = new Command()

program
  .command('build <description>')
  .option('--no-deploy', 'Output code locally without deploying')
  .option('--output <path>', 'Output directory for --no-deploy', './agent-output')
  .option('--stream', 'Show live build log')
  .action(async (description, opts) => {
    const config = getConfigFromEnv()
    const spec = { description, deploy: opts.deploy, output: opts.output }

    if (opts.stream) {
      // Ink renders a live terminal UI
      const { waitUntilExit } = render(
        React.createElement(BuildLogApp, { spec, config })
      )
      await waitUntilExit()
    } else {
      for await (const event of runAgentForge(spec, config)) {
        console.log(`[${event.step}] ${event.message}`)
        if (event.step === 'complete') {
          console.log(`\n✅ Live URL: ${(event.data as any).liveUrl}`)
        }
      }
    }
  })

program.parse()
```

---

## 10. CODING RULES — NEVER VIOLATE THESE

### Framework rules
- Always use **Next.js 15 App Router** (`app/` directory). Never `pages/`.
- Always use **TypeScript**. Never plain JS.
- Always use **Tailwind CSS** for styling. Never CSS modules, styled-components, or inline styles.
- Never use `localStorage` or `sessionStorage`. Use server state or Supabase for persistence.

### AI SDK rules
- Import from `"ai"` and `"@ai-sdk/anthropic"`. Never raw `fetch` to Anthropic API.
- Always use `streamText` + `toDataStreamResponse()` on server for chat routes.
- Always use `useChat` on the client for streaming chat UI.
- Always define tool parameters with **Zod schemas**. Never plain objects.
- Use `ToolLoopAgent` for ScaffoldAgent. Use `generateText` for Orchestrator and Research agents.
- **Model routing**: Haiku for fast/cheap reasoning, Sonnet only for ScaffoldAgent.

### Model strings (exact)
```typescript
anthropic('claude-sonnet-4-20250514')    // ScaffoldAgent only
anthropic('claude-haiku-4-5-20251001')   // Orchestrator, ResearchAgent
```

### Package rules
- **Agent logic always goes in `packages/core`**. Never in `apps/web` directly.
- `packages/sdk` only re-exports from `packages/core` — no new logic.
- `apps/cli` only imports from `packages/core` — no new agent logic.
- Use **workspace imports**: `import { runAgentForge } from '@agentforge/core'`

### MCP rules
- Use `experimental_createMCPClient` from `"ai"` for MCP connections.
- Always call `mcpClient.close()` after use.
- Always call `mcpClient.tools()` to auto-discover — never manually define MCP tool schemas.

### Cost rules
- Never call Sonnet from Orchestrator, ResearchAgent, UIAgent, DeployAgent, or NotifyAgent.
- Log token usage from every LLM call to build the `CostBreakdown` in `BuildResult`.

### WDK rules
- Any operation that takes >10 seconds goes through WDK. Never in a regular API route.
- Deploy pipeline: WDK only. Never call Vercel deploy from a regular Next.js route.

### Environment variable rules
- Always access via `process.env.VARIABLE_NAME`. Never hardcode.
- All env vars are defined in `.env.local` for local dev and Vercel dashboard for prod.
- `getConfigFromEnv()` helper reads all config — create this in `packages/core/src/config.ts`.

### Error handling rules
- Wrap every agent call in try/catch.
- On agent failure, yield a `RunEvent` with `status: 'failed'` and continue if possible (fail gracefully).
- WDK handles retries for deploy — don't add manual retry logic in DeployAgent.

---

## 11. ENVIRONMENT VARIABLES (COMPLETE LIST)

```bash
# AI Models
ANTHROPIC_API_KEY=sk-ant-...
VERCEL_AI_GATEWAY_KEY=...             # For Vercel AI Gateway model routing

# Sponsor — REQUIRED, first-class feature in ResearchAgent
SERPAPI_KEY=...

# Vercel Infrastructure
VERCEL_TOKEN=...                      # Vercel MCP + WDK + deploy
VERCEL_TEAM_ID=...                    # Optional

# ChatSDK Notifications
SLACK_BOT_TOKEN=...
SLACK_CHANNEL_ID=...
DISCORD_WEBHOOK_URL=...

# App
NEXT_PUBLIC_APP_URL=https://agentforge.vercel.app
```

---

## 12. BUILD + RUN COMMANDS

```bash
# Setup monorepo
npm install                           # installs all workspaces
npx turbo build                       # builds all packages in order

# Development
npx turbo dev                         # runs all apps in dev mode
cd apps/web && npm run dev            # web only

# CLI development
cd apps/cli && npm run build
node bin/agentforge.js build "test agent"

# Publish packages (Day 4–5)
cd packages/core && npm publish --access public
cd packages/sdk && npm publish --access public
cd apps/cli && npm publish --access public

# Deploy web app
cd apps/web && vercel --prod
```

---

## 13. TURBO CONFIG

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

---

## 14. DEMO SCRIPT (for AI to help prepare)

When asked to help with the demo or pitch, use this script:

1. **0:00** — Type: "Build me an agent that finds AI events in Manila and posts to Slack"
2. **0:30** — Research phase: SerpApi MCP fires, real results shown with source badges
3. **1:00** — Scaffold phase: Sonnet streams code generation live
4. **1:30** — UI phase: v0 preview appears automatically
5. **2:00** — Deploy phase: WDK build log ticks through steps
6. **2:30** — Notify phase: Slack message appears with live URL
7. **3:00** — Click claim URL: Vercel ownership transfer modal
8. **3:30** — Switch to terminal: run `agentforge build "..."` — same result in CLI
9. **4:00–5:00** — Q&A: explain parallel agents, cost model ($0.07/run), SDK, monorepo

---

## 15. KNOWN MVP SCOPE LIMITS

| Feature | Status |
|---|---|
| GitHub MCP (repo creation) | Stretch goal — skip if time constrained |
| v0 programmatic API | May fallback to hardcoded v0 prompt if API access limited |
| Discord notifications | Stretch — Slack is primary |
| Multi-framework scaffold | MVP generates Next.js only |
| Auth for generated agents | Not in MVP — generated agents are public |
| Database for generated agents | Not in MVP — stateless agents only |

---

## 16. WHAT MAKES THIS NOVEL (use in pitch + README)

> "Every AI builder today generates apps — systems you visit in a browser.
> AgentForge generates agents — systems that keep running after you close the browser.
> The output is not a webpage. It's a worker.
> And at $0.07 per agent built, it's the most cost-efficient agent factory on Vercel."

The parallel specialist agent architecture is the key differentiator:
- Orchestrator routes cheaply with Haiku
- Only Scaffold calls Sonnet (the expensive one)
- Deploy, UI, and Notify cost $0 in LLM tokens
- Total 80% cheaper than a single monolithic Claude call

---

*Last updated: April 26, 2026*
*Builder: Ken Patrick Garcia — Zero to Agent Manila 2026*
*Stack: Next.js 15 · Turborepo · Vercel AI SDK 6 · Claude API · SerpApi · Vercel WDK · ChatSDK*
