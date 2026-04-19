#!/usr/bin/env node
import { program } from 'commander';
import { WsBridge } from './bridge.js';
import { runAgent } from './agent.js';
import { writeOutput } from './output.js';

program
  .name('pi-agent')
  .description('PI agent — prospect intelligence for Basanite')
  .option('--min-score <n>', 'Minimum intent score to include (0–4)', v => parseInt(v, 10), 2)
  .option('--limit <n>',     'Max number of prospects to return',      v => parseInt(v, 10), 50)
  .option('--vertical <tag>', 'Filter by Crunchbase industry tag (optional)')
  .parse();

const flags = program.opts();

console.log('[pi-agent] Starting up...');
console.log(`  min-score : ${flags.minScore}`);
console.log(`  limit     : ${flags.limit}`);
if (flags.vertical) console.log(`  vertical  : ${flags.vertical}`);
console.log();
console.log('[pi-agent] Make sure Chrome is open with the ChromeFlow extension active.');
console.log();

const bridge = new WsBridge();

// Wait for the Chrome extension to connect (it auto-connects to ws://localhost:7878)
await bridge.listen();

let prospects = [];
try {
  prospects = await runAgent(bridge, flags);
} catch (err) {
  console.error('\n[pi-agent] Agent error:', err.message);
  process.exitCode = 1;
} finally {
  bridge.close();
}

if (prospects.length > 0) {
  writeOutput(prospects);
} else {
  console.log('[pi-agent] No prospects collected.');
}
