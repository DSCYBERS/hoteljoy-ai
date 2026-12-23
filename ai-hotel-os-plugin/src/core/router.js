function selectWorkflow(task) {
  const t = task.toLowerCase();
  if (/ota|booking\.com|expedia|agoda|airbnb|makemytrip|goibibo|trip\.com|google hotels|ari/.test(t)) return 'ota-connectivity';
  if (/inventory|availability|rate plan|crs|oversell/.test(t)) return 'inventory';
  if (/revenue|adr|revpar|forecast|pricing/.test(t)) return 'revenue';
  if (/event|market intelligence|competitor|demand signal/.test(t)) return 'market-intelligence';
  if (/reservation|check.?in|check.?out|housekeeping|room status|property setup/.test(t)) return 'hotel-operation';
  return 'hotel-operation';
}

function inferRiskTags(task) {
  const t = task.toLowerCase();
  const tags = [];
  if (/production|live data/.test(t)) tags.push('production_data');
  if (/payment|refund|invoice|folio/.test(t)) tags.push('payments');
  if (/live ota|publish.*ota|push.*rate/.test(t)) tags.push('ota_live_sync');
  if (/auth|rbac|tenant|permission/.test(t)) tags.push('auth_or_tenancy');
  if (/migration|schema|database change/.test(t)) tags.push('schema_migration');
  if (/pricing|rate recommendation/.test(t)) tags.push('pricing_logic');
  if (/reservation|check.?in|check.?out/.test(t)) tags.push('reservation_logic');
  if (/css|layout|responsive|frontend only/.test(t)) tags.push('ui_only');
  return tags;
}

module.exports = { selectWorkflow, inferRiskTags };
