#!/usr/bin/env node
const { execSync } = require('child_process');

const query = `SELECT old_decision, do_not_send, hold, status, COUNT(*) as count FROM reengagement_contacts WHERE (old_decision IS NOT NULL AND old_decision != '') OR do_not_send = 1 OR hold = 1 GROUP BY old_decision, do_not_send, hold, status`;

try {
  const result = execSync(`npx wrangler d1 execute ceilings-db --remote --command="${query}" --json`, {
    cwd: '/Users/jessicatolon/ceilings-campaign-dashboard',
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024
  });

  const parsed = JSON.parse(result);
  if (parsed[0] && parsed[0].results) {
    console.log('\n📊 BREAKDOWN OF 59 CARRIED-OVER DECISIONS\n');
    console.log('old_decision | do_not_send | hold | current_status | count');
    console.log('-------------|-------------|------|----------------|------');

    let yesCount = 0, noCount = 0, laterCount = 0, dnsCount = 0, holdCount = 0;

    for (const row of parsed[0].results) {
      console.log(`${(row.old_decision || '').padEnd(12)} | ${String(row.do_not_send).padEnd(11)} | ${String(row.hold).padEnd(4)} | ${(row.status || '').padEnd(14)} | ${row.count}`);

      if (row.old_decision === 'yes') yesCount += row.count;
      if (row.old_decision === 'no') noCount += row.count;
      if (row.old_decision === 'later') laterCount += row.count;
      if (row.do_not_send === 1) dnsCount += row.count;
      if (row.hold === 1) holdCount += row.count;
    }

    console.log('\n📋 SUMMARY:');
    console.log(`  Old Yes:       ${yesCount}`);
    console.log(`  Old No:        ${noCount}`);
    console.log(`  Old Later:     ${laterCount}`);
    console.log(`  do_not_send:   ${dnsCount}`);
    console.log(`  hold:          ${holdCount}`);
  }
} catch (e) {
  console.error('Error:', e.message);
}
