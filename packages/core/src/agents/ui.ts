import { AgentSpec, AgentForgeConfig } from '../types'

export interface UIResult {
  code: string;
  previewUrl: string;
}

export async function runUIAgent(spec: AgentSpec, config: AgentForgeConfig): Promise<UIResult> {
  // Provide a mocked implementation for the v0 API interaction since we don't have a v0 API key.
  return {
    code: `// Generated UI code from v0 for: ${spec.description}`,
    previewUrl: 'https://v0.dev/preview/mock-preview-url'
  }
}
