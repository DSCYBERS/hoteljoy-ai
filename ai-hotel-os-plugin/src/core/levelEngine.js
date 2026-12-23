const fs = require('fs');
const path = require('path');

function loadConfig(root) {
  return JSON.parse(fs.readFileSync(path.join(root, 'config/plugin.config.json'), 'utf8'));
}

function rank(level) {
  return { light: 1, standard: 2, deep: 3, critical: 4 }[level] || 2;
}

function maxLevel(a, b) {
  return rank(a) >= rank(b) ? a : b;
}

function resolveLevel({ root, requestedLevel, agentLevel, riskTags = [] }) {
  const cfg = loadConfig(root);
  let level = requestedLevel || agentLevel || cfg.defaultLevel;
  for (const tag of riskTags) {
    const escalated = cfg.riskEscalation[tag];
    if (escalated) level = maxLevel(level, escalated);
  }
  return { level, policy: cfg.levels[level] };
}

module.exports = { resolveLevel, maxLevel };
