import { AgentSpec, AgentForgeConfig } from '../types';
import { DeployResult } from './deploy';

export interface NotifyResult {
  sent: boolean;
  channels: string[];
}

export async function runNotifyAgent(
  deployResult: DeployResult,
  spec: AgentSpec,
  config: AgentForgeConfig
): Promise<NotifyResult> {
  let sent = false;
  let channels: string[] = [];

  if (!deployResult.liveUrl) {
    return { sent, channels };
  }

  const message = `Agent Deployed!\nLive URL: ${deployResult.liveUrl}\nClaim URL: ${deployResult.claimUrl}`;

  if (spec.notify?.slack && config.slackBotToken) {
    try {
      // Mock fetch to avoid spamming
      /*
      await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.slackBotToken}`,
        },
        body: JSON.stringify({
          channel: spec.notify.slack,
          text: message,
        }),
      });
      */
      console.log(`[Mock] Sending to Slack channel ${spec.notify.slack}:`, message);
      sent = true;
      channels.push('slack');
    } catch (error) {
      console.error('Failed to notify Slack', error);
    }
  }

  if (spec.notify?.discord && config.discordWebhookUrl) {
    try {
      // Mock fetch
      /*
      await fetch(config.discordWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: message,
        }),
      });
      */
      console.log(`[Mock] Sending to Discord webhook ${spec.notify.discord}:`, message);
      sent = true;
      channels.push('discord');
    } catch (error) {
      console.error('Failed to notify Discord', error);
    }
  }

  return { sent, channels };
}
