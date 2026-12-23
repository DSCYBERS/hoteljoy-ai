class ProjectState {
  constructor() {
    this.findings = [];
    this.decisions = [];
    this.artifacts = {};
    this.blockers = [];
    this.tests = [];
    this.externalConnections = {};
  }
  addFinding(agent, finding) { this.findings.push({ agent, ...finding }); }
  addDecision(agent, decision) { this.decisions.push({ agent, ...decision }); }
  addArtifact(key, value) { this.artifacts[key] = value; }
  addBlocker(blocker) { this.blockers.push(blocker); }
  addTest(result) { this.tests.push(result); }
  setConnection(provider, value) { this.externalConnections[provider] = value; }
  snapshot() { return JSON.parse(JSON.stringify(this)); }
}
module.exports = { ProjectState };
