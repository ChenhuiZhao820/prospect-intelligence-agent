import { writeFileSync } from 'fs';
import { resolve } from 'path';

const FIELDS = [
  'company', 'website', 'intent_score', 'open_tech_roles',
  'funding_stage', 'ats_detected', 'outreach_subject', 'outreach_body', 'source_url'
];

function csvEscape(value) {
  const str = String(value ?? '');
  return str.includes(',') || str.includes('"') || str.includes('\n')
    ? `"${str.replace(/"/g, '""')}"`
    : str;
}

export function writeOutput(prospects, dir = '.') {
  const jsonPath = resolve(dir, 'prospects.json');
  const csvPath = resolve(dir, 'prospects.csv');

  writeFileSync(jsonPath, JSON.stringify(prospects, null, 2));

  const rows = [
    FIELDS.join(','),
    ...prospects.map(p => FIELDS.map(f => csvEscape(p[f])).join(','))
  ];
  writeFileSync(csvPath, rows.join('\n'));

  console.log(`\n[pi-agent] ${prospects.length} prospects written:`);
  console.log(`  ${jsonPath}`);
  console.log(`  ${csvPath}`);
}
