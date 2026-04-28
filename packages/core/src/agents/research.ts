import { experimental_createMCPClient, generateText } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { AgentSpec, AgentForgeConfig } from '../types';

export async function runResearchAgent(spec: AgentSpec, config: AgentForgeConfig) {
  const mcpClient = await experimental_createMCPClient({
    transport: {
      type: 'sse',
      url: `https://serpapi.com/mcp?api_key=${config.serpApiKey}`,
    }
  });

  const tools = await mcpClient.tools();

  let text = '';
  try {
    const response = await generateText({
      model: createAnthropic({ apiKey: config.anthropicKey })('claude-haiku-4-5-20251001'),
      tools,
      maxSteps: 5,
      system: 'Find the best APIs and tools for building this agent. Return structured JSON.',
      prompt: spec.description,
    });
    text = response.text;
  } finally {
    await mcpClient.close();
  }

  const cleanText = text.replace(/```json\n?|\n?```/g, '').trim();
  return JSON.parse(cleanText);
}