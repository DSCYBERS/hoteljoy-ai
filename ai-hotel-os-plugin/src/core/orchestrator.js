const fs = require('fs');
const path = require('path');
const { selectWorkflow, inferRiskTags } = require('./router');
const { resolveLevel } = require('./levelEngine');
const { ProjectState } = require('./state');

class HotelOSOrchestrator {
  constructor(root) {
    this.root = root;
    this.agents = JSON.parse(fs.readFileSync(path.join(root, 'config/agents.json'), 'utf8'));
    this.workflows = JSON.parse(fs.readFileSync(path.join(root, 'config/workflows.json'), 'utf8'));
    this.state = new ProjectState();
  }

  plan(task, requestedLevel) {
    const workflowName = selectWorkflow(task);
    const wf = this.workflows[workflowName];
    const riskTags = inferRiskTags(task);
    const agentMap = Object.fromEntries(this.agents.map(a => [a.id, a]));
    const steps = wf.steps.map(id => {
      const agent = agentMap[id];
      const resolved = resolveLevel({ root: this.root, requestedLevel: requestedLevel || wf.level, agentLevel: agent.defaultLevel, riskTags });
      return { agent: id, name: agent.name, level: resolved.level, policy: resolved.policy, outputs: agent.outputs };
    });
    return { task, workflow: workflowName, riskTags, acceptance: wf.acceptance, steps };
  }

  externalActionAllowed(provider, connection, action) {
    if (!connection) return { allowed: false, reason: 'Provider is not configured.' };
    if (connection.mode === 'mock') return { allowed: false, reason: 'Mock provider cannot perform external actions.' };
    if (connection.mode === 'sandbox') return { allowed: true, live: false };
    if (connection.mode === 'live' && connection.approved === true) return { allowed: true, live: true };
    return { allowed: false, reason: `Live ${provider} action requires approved integration state.` };
  }
}

module.exports = { HotelOSOrchestrator };
