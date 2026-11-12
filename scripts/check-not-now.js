#!/usr/bin/env node
const { execSync } = require('child_process');

const query = `SELECT email, old_decision, round2_status, badge, status_reason FROM reengagement_contacts WHERE status = 'not_now'`;

try {
  const result = execSync(`npx wrangler d1 execute ceilings-db --remote --command="${query}" --json`, {
    cwd: '/Users/jessicatolon/ceilings-campaign-dashboard',
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024
  });

  const parsed = JSON.parse(result);
  if (parsed[0] && parsed[0].results) {
    console.log('\n📋 NOT NOW TAB BREAKDOWN (6 contacts)\n');
    console.log('Email | Old Decision | Round 2 Status | Badge');
    console.log('------|--------------|----------------|------');

    for (const row of parsed[0].results) {
      const email = (row.email || '').substring(0, 30).padEnd(30);
      const decision = (row.old_decision || '').padEnd(12);
      const r2 = (row.round2_status || '').substring(0, 25).padEnd(25);
      const badge = row.badge || '';
      console.log(`${email} | ${decision} | ${r2} | ${badge}`);
    }
  }
} catch (e) {
  console.error('Error:', e.message);
}
