# AgentForge: Gemini Context

AgentForge is a meta-agent platform that transforms plain English descriptions into fully deployed AI agents on Vercel. This project is currently in the **specification and planning phase** for the "Zero to Agent" Hackathon (April 24 – May 4, 2026).

## Project Overview

- **Core Goal:** Generate autonomous agents (not just apps) that perform ongoing tasks.
- **Key Innovation:** A parallel specialist agent architecture that reduces LLM costs by ~80% by routing tasks between Claude Haiku (orchestration/research) and Claude Sonnet (scaffold/codegen).
- **Architecture:** A Turborepo monorepo consisting of:
  - `apps/web`: Next.js 15 dashboard for building and monitoring agents.
  - `apps/cli`: Commander.js + Ink terminal interface.
  - `packages/core`: The central engine containing all agent logic and orchestrations.
  - `packages/sdk`: A thin TypeScript wrapper for third-party integration.

## Tech Stack

- **Framework:** Next.js 15 (App Router), Turborepo.
- **AI Integration:** Vercel AI SDK 6, ToolLoopAgent.
- **Models:** Claude 3.5 Sonnet (Scaffolding), Claude 3.5 Haiku (Orchestration & Research).
- **Infrastructure:** Vercel Workflow Dev Kit (WDK) for durable deployments, Vercel ChatSDK for notifications.
- **External APIs:** SerpApi (Research), Vercel MCP (Deployment).
- **Styling:** Tailwind CSS.

## Intended Build & Run Commands

*Note: These commands are based on the project specification and require the project structure to be scaffolded.*

- **Install Dependencies:** `npm install`
- **Build Project:** `npx turbo build`
- **Development Mode:** `npx turbo dev`
- **CLI Build:** `cd apps/cli && npm run build`
- **CLI Usage:** `node bin/agentforge.js build "your agent description"`

## Development Conventions (from STACK.md)

- **Source of Truth:** `STACK.md` is the absolute authority on architecture and coding rules.
- **Package Boundaries:** All agent logic **must** reside in `packages/core`. Never put orchestration logic in `apps/web`.
- **Framework Rules:** Always use App Router (`app/`), TypeScript, and Tailwind CSS. Never use `pages/` or plain CSS.
- **AI SDK Patterns:**
  - Define all tool parameters with **Zod schemas**.
  - Use `streamText` + `toDataStreamResponse()` for chat routes.
  - Use `useChat` for client-side streaming.
- **Durable Workflows:** Any operation exceeding 10 seconds (like deployment) **must** use Vercel WDK.
- **Cost Efficiency:** Never use Sonnet for routing or research; reserve it for the `ScaffoldAgent`.

## Key Files

- `README (1).md`: High-level project pitch, problem statement, and competitive analysis.
- `STACK.md`: Deep technical briefing, architecture diagrams, type definitions, and strict coding rules.
- `GEMINI.md`: This file, providing context for Gemini CLI interactions.
