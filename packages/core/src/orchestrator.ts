import { AgentSpec, AgentForgeConfig, RunEvent, BuildResult } from './types';
import { runResearchAgent } from './agents/research';
import { runScaffoldAgent } from './agents/scaffold';
import { runUIAgent } from './agents/ui';
import { runDeployAgent } from './agents/deploy';
import { runNotifyAgent } from './agents/notify';

export async function* runAgentForge(
  spec: AgentSpec,
  config: AgentForgeConfig
): AsyncGenerator<RunEvent, BuildResult | void, unknown> {
  const startTime = Date.now();
  yield { step: 'research', status: 'running', message: 'Researching tools...', timestamp: Date.now() };

  try {
    // Run Research first to satisfy data dependency
    const toolReport = await runResearchAgent(spec, config);
    yield { step: 'research', status: 'done', message: 'Research complete', data: toolReport, timestamp: Date.now() };

    yield { step: 'scaffold', status: 'running', message: 'Scaffolding codebase...', timestamp: Date.now() };
    const scaffoldResult = await runScaffoldAgent(spec, toolReport, config);
    yield { step: 'scaffold', status: 'done', message: 'Scaffold complete', data: scaffoldResult, timestamp: Date.now() };

    // UIAgent phase
    yield { step: 'ui', status: 'running', message: 'Generating UI...', timestamp: Date.now() };
    const uiResult = await runUIAgent(spec, config);
    yield { step: 'ui', status: 'done', message: 'UI complete', data: uiResult, timestamp: Date.now() };

    // Deploy phase
    yield { step: 'deploy', status: 'running', message: 'Deploying agent...', timestamp: Date.now() };
    const deployResult = await runDeployAgent(spec, config, scaffoldResult.code, uiResult.code);
    yield { step: 'deploy', status: 'done', message: 'Deploy complete', data: deployResult, timestamp: Date.now() };

    // Notify phase
    yield { step: 'notify', status: 'running', message: 'Sending notifications...', timestamp: Date.now() };
    const notifyResult = await runNotifyAgent(deployResult, spec, config);
    yield { step: 'notify', status: 'done', message: 'Notify complete', data: notifyResult, timestamp: Date.now() };

    const duration = Date.now() - startTime;
    
    // Compile final BuildResult
    const buildResult: BuildResult = {
      liveUrl: deployResult.liveUrl,
      claimUrl: deployResult.claimUrl,
      code: scaffoldResult.code,
      uiCode: uiResult.code,
      agents: ['research', 'scaffold', 'ui', 'deploy', 'notify'],
      cost: {
        orchestrator: 0,
        research: 0,
        scaffold: 0,
        total: 0
      }, // Mock cost data for now
      duration
    };

    yield { step: 'complete', status: 'done', message: 'Pipeline complete', data: buildResult, timestamp: Date.now() };
    
    return buildResult;
  } catch (error) {
    yield { 
      step: 'error', 
      status: 'failed', 
      message: error instanceof Error ? error.message : 'Unknown error', 
      timestamp: Date.now() 
    };
  }
}
