#!/usr/bin/env node
const { execSync } = require('child_process');

const query = `SELECT status, COUNT(*) as count FROM reengagement_contacts GROUP BY status`;

try {
  const result = execSync(`npx wrangler d1 execute ceilings-db --remote --command="${query}" --json`, {
    cwd: '/Users/jessicatolon/ceilings-campaign-dashboard',
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024
  });

  const parsed = JSON.parse(result);
  if (parsed[0] && parsed[0].results) {
    console.log('\n📋 NEW TAB COUNTS\n');
    console.log('Tab               | Count');
    console.log('------------------|------');

    const order = ['to_review', 'approved', 'not_now', 'already_contacted', 'cant_email'];
    const counts = {};
    for (const row of parsed[0].results) {
      counts[row.status] = row.count;
    }

    for (const status of order) {
      const label = status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).padEnd(17);
      console.log(`${label} | ${counts[status] || 0}`);
    }

    console.log('\nTotal:', Object.values(counts).reduce((a, b) => a + b, 0));
  }
} catch (e) {
  console.error('Error:', e.message);
}
