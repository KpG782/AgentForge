import { runAgentForge, AgentForgeConfig, AgentSpec, BuildResult } from '@agentforge/core';

export class AgentForge {
  constructor(private config: AgentForgeConfig) {}

  buildStream(spec: AgentSpec) {
    return runAgentForge(spec, this.config);
  }

  async build(spec: AgentSpec): Promise<BuildResult> {
    const generator = runAgentForge(spec, this.config);
    let result: BuildResult | void;

    while (true) {
      const { value, done } = await generator.next();
      if (done) {
        result = value;
        break;
      }
    }

    if (!result) {
      throw new Error('Build failed to return a result');
    }

    return result;
  }
}
