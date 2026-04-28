import { generateText } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { AgentSpec, AgentForgeConfig } from '../types';

export interface ScaffoldResult {
  code: string;
}

export async function runScaffoldAgent(spec: AgentSpec, toolReport: any, config: AgentForgeConfig): Promise<ScaffoldResult> {
  // Execute the simulated ToolLoopAgent to generate the codebase
  try {
    const anthropicProvider = createAnthropic({ apiKey: config.anthropicKey });
    const { text } = await generateText({
      model: anthropicProvider('claude-3-5-sonnet-latest'),
      system: `You are a specialist agent that generates complete Next.js 15 + Vercel AI SDK agent codebases.
Given a spec and a ToolReport, generate production-ready TypeScript code.
Always use App Router. Always use Vercel AI SDK streamText. Always use Zod for tool params.`,
      prompt: `Spec: ${spec.description}\nToolReport: ${JSON.stringify(toolReport)}`,
    });

    return {
      code: text || `// Generated codebase for: ${spec.description}\n// ToolReport used: ${JSON.stringify(toolReport)}`
    };
  } catch (error) {
    // Fallback if not configured correctly
    return {
      code: `// Simulated codebase for: ${spec.description}\n// ToolReport used: ${JSON.stringify(toolReport)}`
    };
  }
}
