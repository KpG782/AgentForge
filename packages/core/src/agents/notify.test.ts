import test from 'node:test';
import assert from 'node:assert/strict';
import { runNotifyAgent } from './notify';
import { AgentSpec, AgentForgeConfig } from '../types';
import { DeployResult } from './deploy';

test('runNotifyAgent returns multiple channels if both slack and discord are configured', async () => {
  const spec = {
    description: 'test-agent',
    notify: {
      slack: 'C123',
      discord: 'https://discord.com/api/webhooks/123/abc',
    },
  } as AgentSpec;

  const config = {
    slackBotToken: 'xoxb-123',
    discordWebhookUrl: 'https://discord.com/api/webhooks/123/abc',
  } as AgentForgeConfig;

  const deployResult = {
    liveUrl: 'https://live.com',
    claimUrl: 'https://claim.com',
  } as DeployResult;

  const result = await runNotifyAgent(deployResult, spec, config);

  // Since we are mocking the fetch, the console.log is the only side-effect.
  // But we can check the return value.
  assert.equal(result.sent, true);
  // It should now return channels as an array
  assert.deepEqual((result as any).channels, ['slack', 'discord']);
});

test('runNotifyAgent returns empty channels if no deploy URL', async () => {
  const spec = {
    description: 'test-agent',
    notify: {
      slack: 'C123',
    },
  } as AgentSpec;

  const config = {
    slackBotToken: 'xoxb-123',
  } as AgentForgeConfig;

  const deployResult = {} as DeployResult;

  const result = await runNotifyAgent(deployResult, spec, config);

  assert.equal(result.sent, false);
  assert.deepEqual((result as any).channels, []);
});
