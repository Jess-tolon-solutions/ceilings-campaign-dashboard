#!/usr/bin/env node
// Import re-engagement data with carry-over - generates SQL and runs via wrangler d1 execute

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const CSV_PATH = process.argv[2] || path.join(process.env.HOME, 'Downloads', 'CRU_Reengagement_Master.csv');
const PROJECT_DIR = '/Users/jessicatolon/ceilings-campaign-dashboard';

// Holds that mean we can't send
const CANT_SEND_HOLDS = [
  'outside service area',
  'billing inbox',
  'unknown contact',
  'corporate, not local',
  'corporate not local',
  'not a primary email',
  'duplicate org',
  'jess removed'
];

function parseCSV(text) {
  const lines = text.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = [];
    let current = '';
    let inQuotes = false;

    for (const char of lines[i]) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());

    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });
    rows.push(row);
  }

  return rows;
}

function getEmailVersion(segment) {
  switch (segment) {
    case 'Last 12 Months':
      return 'recent';
    case '1-3 Years':
      return 'lapsed';
    default:
      return 'dormant';
  }
}

function determineStatus(row, isBiloholding) {
  const campaign1 = row['Campaign 1 (Sept)'] || '';
  const round2 = (row['Round 2 (Nov)'] || '').toLowerCase();
  const contacted = row['Contacted'] === 'Yes';

  if (campaign1.includes('Bounced')) {
    return { status: 'cant_email', reason: 'Campaign 1 bounce', badge: '' };
  }

  if (isBiloholding) {
    return { status: 'to_review', reason: '', badge: 'Check before approving' };
  }

  if (round2.includes('scheduled')) {
    return { status: 'already_contacted', reason: 'Scheduled - Round 2 (Nov 5)', badge: 'Sent Nov 5' };
  }

  if (contacted) {
    return { status: 'already_contacted', reason: 'Marked as contacted', badge: '' };
  }

  if (round2.includes('held')) {
    for (const cantSend of CANT_SEND_HOLDS) {
      if (round2.includes(cantSend)) {
        return { status: 'cant_email', reason: row['Round 2 (Nov)'], badge: '' };
      }
    }

    if (round2.includes('warm tier') || round2.includes('warm-tier')) {
      return { status: 'to_review', reason: row['Round 2 (Nov)'], badge: 'Warm-tier email' };
    }

    if (round2.includes('needs jonathan')) {
      return { status: 'to_review', reason: row['Round 2 (Nov)'], badge: 'Your call' };
    }

    if (round2.includes('already got campaign 1')) {
      return { status: 'cant_email', reason: row['Round 2 (Nov)'], badge: '' };
    }

    return { status: 'cant_email', reason: row['Round 2 (Nov)'], badge: '' };
  }

  return { status: 'to_review', reason: '', badge: '' };
}

function escapeSQL(str) {
  if (str === null || str === undefined) return 'NULL';
  return "'" + String(str).replace(/'/g, "''") + "'";
}

// Step 1: Get existing decisions from database
console.log('Fetching existing decisions from database...');
let oldDecisions = new Map();

try {
  const result = execSync(`npx wrangler d1 execute ceilings-db --remote --command="SELECT c.email, cs.decision, c.do_not_send, c.hold FROM clients c LEFT JOIN campaign_selections cs ON c.id = cs.client_id WHERE c.email IS NOT NULL AND c.email != ''" --json`, {
    cwd: PROJECT_DIR,
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'pipe']
  });

  const parsed = JSON.parse(result);
  if (parsed[0] && parsed[0].results) {
    for (const row of parsed[0].results) {
      if (row.email) {
        const emailLower = row.email.toLowerCase();
        const existing = oldDecisions.get(emailLower);
        if (!existing || (row.do_not_send && !existing.do_not_send) || (row.hold && !existing.hold)) {
          oldDecisions.set(emailLower, {
            decision: row.decision || '',
            do_not_send: row.do_not_send || 0,
            hold: row.hold || 0
          });
        }
      }
    }
  }
  console.log(`Loaded ${oldDecisions.size} existing client records`);
} catch (e) {
  console.log('Could not load existing decisions (table may not exist)');
}

// Step 2: Archive old tables
console.log('\nArchiving old tables...');
try {
  execSync(`npx wrangler d1 execute ceilings-db --remote --command="INSERT OR IGNORE INTO clients_archive SELECT * FROM clients"`, {
    cwd: PROJECT_DIR,
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'pipe']
  });
  execSync(`npx wrangler d1 execute ceilings-db --remote --command="INSERT OR IGNORE INTO campaign_selections_archive SELECT * FROM campaign_selections"`, {
    cwd: PROJECT_DIR,
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'pipe']
  });
  console.log('Archived old tables');
} catch (e) {
  console.log('Could not archive (tables may not exist or already archived)');
}

// Step 3: Parse CSV and group by email
const text = fs.readFileSync(CSV_PATH, 'utf-8');
const rows = parseCSV(text);

console.log(`\nParsing ${rows.length} rows from CSV...`);

const grouped = new Map();
let skipped = 0;

for (const row of rows) {
  const email = row['Email']?.trim();
  if (!email) {
    skipped++;
    continue;
  }

  const emailLower = email.toLowerCase();
  const isBiloholding = emailLower.includes('bilohol');
  const { status, reason, badge } = determineStatus(row, isBiloholding);

  if (grouped.has(emailLower)) {
    const existing = grouped.get(emailLower);
    existing.clientNames.push(row['Client Name']);
    existing.rawRows.push(row);

    if (row['Last Invoice Date'] > existing.lastInvoiceDate) {
      existing.lastInvoiceDate = row['Last Invoice Date'];
    }

    if (!existing.phone && row['Phone']) {
      existing.phone = row['Phone'];
    }

    const statusPriority = { cant_email: 3, already_contacted: 2, to_review: 1 };
    if (statusPriority[status] > statusPriority[existing.status]) {
      existing.status = status;
      existing.statusReason = reason;
    }

    if (isBiloholding) {
      existing.isBiloholding = true;
      existing.badge = 'Check before approving';
    }

    if (badge && !existing.badge) {
      existing.badge = badge;
    }
  } else {
    grouped.set(emailLower, {
      email,
      clientNames: [row['Client Name']],
      phone: row['Phone'] || '',
      jobType: row['Job Type'] || '',
      lastInvoiceDate: row['Last Invoice Date'] || '',
      segment: row['Segment'] || '',
      emailVersion: getEmailVersion(row['Segment'] || ''),
      campaign1Status: row['Campaign 1 (Sept)'] || '',
      round2Status: row['Round 2 (Nov)'] || '',
      round2Note: row['Round 2 Note'] || '',
      contacted: row['Contacted'] === 'Yes',
      source: row['Source'] || '',
      rawRows: [row],
      status,
      statusReason: reason,
      badge,
      isBiloholding
    });
  }
}

// Step 4: Count carry-over and status
const statusCounts = { to_review: 0, approved: 0, not_now: 0, already_contacted: 0, cant_email: 0 };
let biloholdingCount = 0;
let decisionsCarriedOver = 0;

for (const contact of grouped.values()) {
  statusCounts[contact.status]++;
  if (contact.isBiloholding) biloholdingCount++;

  const oldData = oldDecisions.get(contact.email.toLowerCase());
  if (oldData && (oldData.decision || oldData.do_not_send || oldData.hold)) {
    decisionsCarriedOver++;
  }
}

console.log(`\nGrouped into ${grouped.size} unique emails (${skipped} skipped)`);
console.log(`Decisions to carry over: ${decisionsCarriedOver}`);

// Step 5: Generate SQL with carry-over
const sqlFile = '/tmp/reengagement_import.sql';
let sql = '-- Re-engagement import with carry-over\nDELETE FROM reengagement_contacts;\n\n';

for (const contact of grouped.values()) {
  const campaign1Sent = contact.campaign1Status ? 1 : 0;
  const emailLower = contact.email.toLowerCase();
  const oldData = oldDecisions.get(emailLower);

  const oldDecision = oldData?.decision || '';
  const doNotSend = oldData?.do_not_send || 0;
  const hold = oldData?.hold || 0;

  sql += `INSERT INTO reengagement_contacts (
  email, client_names, phone, job_type, last_invoice_date,
  segment, email_version, status, status_reason, badge,
  campaign1_status, campaign1_sent, round2_status, round2_note,
  old_decision, do_not_send, hold,
  contacted, source, rows_sharing_email, is_biloholding
) VALUES (
  ${escapeSQL(contact.email)},
  ${escapeSQL(JSON.stringify(contact.clientNames))},
  ${escapeSQL(contact.phone)},
  ${escapeSQL(contact.jobType)},
  ${escapeSQL(contact.lastInvoiceDate)},
  ${escapeSQL(contact.segment)},
  ${escapeSQL(contact.emailVersion)},
  ${escapeSQL(contact.status)},
  ${escapeSQL(contact.statusReason)},
  ${escapeSQL(contact.badge)},
  ${escapeSQL(contact.campaign1Status)},
  ${campaign1Sent},
  ${escapeSQL(contact.round2Status)},
  ${escapeSQL(contact.round2Note)},
  ${escapeSQL(oldDecision)},
  ${doNotSend},
  ${hold},
  ${contact.contacted ? 1 : 0},
  ${escapeSQL(contact.source)},
  ${contact.rawRows.length},
  ${contact.isBiloholding ? 1 : 0}
);\n\n`;
}

fs.writeFileSync(sqlFile, sql);
console.log(`\nGenerated SQL file: ${sqlFile} (${(sql.length / 1024).toFixed(1)} KB)`);
console.log(`Running import via wrangler d1 execute...`);

try {
  const result = execSync(`npx wrangler d1 execute ceilings-db --remote --file=${sqlFile}`, {
    cwd: PROJECT_DIR,
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'pipe']
  });

  // Extract key metrics from result
  if (result.includes('success": true')) {
    console.log('\n✅ Import successful!');
  }
} catch (e) {
  console.error('Import failed:', e.message);
  if (e.stdout) console.log(e.stdout);
  if (e.stderr) console.error(e.stderr);
  process.exit(1);
}

console.log('\n════════════════════════════════════════');
console.log('📊 FINAL IMPORT RESULTS');
console.log('════════════════════════════════════════');
console.log(`\n📧 Contacts imported: ${grouped.size}`);
console.log(`   Rows skipped (no email): ${skipped}`);
console.log(`\n📋 Tab breakdown:`);
console.log(`   To review:         ${statusCounts.to_review}`);
console.log(`   Approved:          ${statusCounts.approved}`);
console.log(`   Not now:           ${statusCounts.not_now}`);
console.log(`   Already contacted: ${statusCounts.already_contacted}`);
console.log(`   Can't email:       ${statusCounts.cant_email}`);
console.log(`\n🔄 Carry-over:`);
console.log(`   Jonathan's decisions/flags carried over: ${decisionsCarriedOver}`);
console.log(`\n⚠️  Flagged:`);
console.log(`   Biloholding entries: ${biloholdingCount}`);
console.log('════════════════════════════════════════\n');
