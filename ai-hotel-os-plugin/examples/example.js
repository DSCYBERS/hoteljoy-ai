const { createPlugin } = require('../src');
const plugin = createPlugin();

for (const task of [
  'Fix reservation checkout bug',
  'Repair availability and oversell protection',
  'Connect Expedia sandbox and import reservations',
  'Publish production rates to Booking.com',
  'Fix revenue dashboard ADR and RevPAR',
  'Repair event discovery source errors'
]) {
  console.log('\nTASK:', task);
  console.dir(plugin.plan(task), { depth: null });
}
