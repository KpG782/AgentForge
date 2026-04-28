import React, { useState, useEffect } from 'react';
import { render, Text, Box } from 'ink';
import { Command } from 'commander';
import { AgentForge } from '@agentforge/sdk';
import type { RunEvent, BuildResult } from '@agentforge/core';

const program = new Command();

program
  .name('agentforge')
  .description('CLI to build autonomous agents')
  .version('1.0.0');

type AppProps = {
  description: string;
};

const App = ({ description }: AppProps) => {
  const [events, setEvents] = useState<RunEvent[]>([]);
  const [result, setResult] = useState<BuildResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function run() {
      try {
        const forge = new AgentForge({
          serpApiKey: process.env.SERPAPI_API_KEY || 'mock-key',
          anthropicKey: process.env.ANTHROPIC_API_KEY || 'mock-key',
          vercelToken: process.env.VERCEL_API_TOKEN || 'mock-token',
          vercelTeamId: process.env.VERCEL_TEAM_ID || 'mock-team',
        });

        const generator = forge.buildStream({
          description
        });

        for await (const event of generator) {
          setEvents(prev => [...prev, event]);
          if (event.step === 'complete' && event.data) {
            setResult(event.data as BuildResult);
          }
          if (event.step === 'error') {
            setError(event.message);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    }
    
    run();
  }, [description]);

  return (
    <Box flexDirection="column" paddingY={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">AgentForge CLI</Text>
        <Text> - Building Agent...</Text>
      </Box>

      {events.map((event, index) => (
        <Box key={index}>
          <Text color="gray">
            {new Date(event.timestamp).toLocaleTimeString([], { hour12: false })}
          </Text>
          <Text>  </Text>
          <Text bold color={event.status === 'failed' ? 'red' : 'green'}>
            [{event.step.toUpperCase()}]
          </Text>
          <Text> {event.message}</Text>
          {event.status === 'running' && <Text color="yellow"> ...</Text>}
        </Box>
      ))}

      {error && (
        <Box marginTop={1}>
          <Text color="red" bold>Error: </Text>
          <Text color="red">{error}</Text>
        </Box>
      )}

      {result && (
        <Box flexDirection="column" marginTop={1} borderStyle="round" borderColor="green" padding={1}>
          <Text bold color="green">🎉 Deployment Successful!</Text>
          <Box marginTop={1} flexDirection="column">
            <Box>
              <Text bold>Live URL:  </Text>
              <Text color="blue">{result.liveUrl}</Text>
            </Box>
            <Box>
              <Text bold>Claim URL: </Text>
              <Text color="blue">{result.claimUrl}</Text>
            </Box>
            <Box>
              <Text bold>Duration:  </Text>
              <Text>{(result.duration / 1000).toFixed(2)}s</Text>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
};

program
  .command('build')
  .description('Build an agent from a description')
  .argument('<description>', 'Description of the agent to build')
  .action((description) => {
    const { waitUntilExit } = render(<App description={description} />);
    waitUntilExit();
  });

program.parse(process.argv);
