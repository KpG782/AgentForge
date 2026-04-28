import { AgentForgeConfig } from './types';

export function getConfigFromEnv(): AgentForgeConfig {
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!anthropicKey) {
    throw new Error('Missing ANTHROPIC_API_KEY environment variable');
  }

  const serpApiKey = process.env.SERPAPI_KEY;
  if (!serpApiKey) {
    throw new Error('Missing SERPAPI_KEY environment variable');
  }

  const vercelToken = process.env.VERCEL_TOKEN;
  if (!vercelToken) {
    throw new Error('Missing VERCEL_TOKEN environment variable');
  }

  return {
    anthropicKey,
    serpApiKey,
    vercelToken,
    vercelTeamId: process.env.VERCEL_TEAM_ID,
    slackBotToken: process.env.SLACK_BOT_TOKEN,
    slackChannelId: process.env.SLACK_CHANNEL_ID,
    discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL,
  };
}