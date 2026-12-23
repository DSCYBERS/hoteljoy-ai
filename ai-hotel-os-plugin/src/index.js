const path = require('path');
const { HotelOSOrchestrator } = require('./core/orchestrator');

function createPlugin(options = {}) {
  const root = options.root || path.resolve(__dirname, '..');
  const orchestrator = new HotelOSOrchestrator(root);
  return {
    name: 'AI Hotel OS Orchestrator',
    plan: (task, level) => orchestrator.plan(task, level),
    state: orchestrator.state,
    canRunExternalAction: (provider, connection, action) => orchestrator.externalActionAllowed(provider, connection, action)
  };
}

module.exports = { createPlugin };
