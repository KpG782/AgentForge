# Vercel v0 Prompt: Best UI Flow for `apps/web`

Use this prompt in v0/Vercel setup to generate a production-ready UI flow for the AgentForge web app.

```txt
Design and generate a complete, modern, dark-themed UI for AgentForge (Next.js 15 App Router + TypeScript + Tailwind CSS), focused on a smooth “Zero to Agent” build-and-deploy flow.

PROJECT CONTEXT
- App name: AgentForge
- Current flow:
  1) User enters an agent description
  2) Frontend POSTs to /api/build with JSON: { spec: { description: string } }
  3) API streams progress events via Server-Sent Events (SSE)
  4) UI renders live build progress
  5) On complete, UI shows deployment result:
     - liveUrl
     - claimUrl
     - duration
- Current page is single-screen and functional. Goal: upgrade to the best UX/UI flow while keeping integration simple.

TECH + CONSTRAINTS
- Next.js 15 App Router only (no pages/)
- TypeScript only
- Tailwind CSS only
- Keep logic compatible with existing API contract (/api/build + streamed events)
- Do not break streaming behavior
- Accessible and responsive by default

DATA CONTRACT (IMPORTANT)
- Request body:
  { "spec": { "description": "..." } }
- Streamed event shape (SSE data lines parse to JSON):
  {
    "step": string,
    "status": "running" | "done" | "failed",
    "message": string,
    "timestamp": string,
    "data"?: any
  }
- Completion event: step === "complete", with data:
  {
    "liveUrl": string,
    "claimUrl": string,
    "duration": number
  }

UI GOALS
1) Clear flow states:
   - Idle (ready to build)
   - Running (live progress)
   - Success (deployment summary + links)
   - Error (clear recovery action)
2) Premium UX:
   - Strong visual hierarchy
   - Helpful empty states
   - Progress timeline/stepper with status chips/icons
   - Sticky build status header while scrolling logs
3) Conversion-focused:
   - Clear CTA (“Deploy Agent”)
   - Input guidance and examples
   - Trust signals (what happens after submit)
4) Developer-friendly integration:
   - Components split cleanly (e.g., BuildForm, ProgressTimeline, EventLog, ResultCard)
   - Keep state model straightforward for current fetch+SSE logic

PAGE STRUCTURE TO GENERATE
- Hero / intro section (title, short value prop)
- Build specification card:
  - Agent description textarea
  - Optional “quick examples” buttons that prefill description
  - Submit CTA with loading state
- Live Build Panel:
  - Step timeline (research/scaffold/ui/deploy/notify style milestones)
  - Real-time event log (timestamp + message + status indicator)
  - Current status banner
- Success Panel:
  - Large success state
  - Live URL + Claim URL cards with copy/open actions
  - Duration metric
  - “Build another agent” reset action
- Error Panel:
  - Human-readable error block
  - Retry button
  - Preserve last description for fast retry

INTERACTION DETAILS
- Disable submit when description is empty or while running
- Auto-scroll event log as new events arrive, but pause auto-scroll if user scrolls up
- Render status colors consistently:
  - running: neutral/accent
  - done: green
  - failed: red
- On success, shift focus to success heading for accessibility
- Support mobile-first layout and desktop split-pane enhancement

DESIGN STYLE
- Dark, high-contrast, minimal, “pro dev tool” aesthetic
- Rounded cards, subtle borders, soft shadows
- Smooth micro-animations (loading spinner, state transitions, reveal on success)
- Use a cohesive spacing and typography scale

OUTPUT FORMAT
- Return App Router-compatible React components in TypeScript with Tailwind classes
- Provide component breakdown and suggested file layout under apps/web/src/app and/or apps/web/src/components
- Keep code practical for direct integration into existing Home page logic
- Include brief integration notes showing where existing SSE parsing and result handling should plug in
```
