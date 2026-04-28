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