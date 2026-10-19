// Runs every *.test.js file in this folder and prints a summary.   Usage: npm test
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const files = fs
  .readdirSync(__dirname)
  .filter((name) => name.endsWith('.test.js'))
  .sort();

let passed = 0;
let failed = 0;
const failedFiles = [];

for (const file of files) {
  const run = spawnSync(process.execPath, [path.join(__dirname, file)], { encoding: 'utf8' });
  const lines = (run.stdout || '').split('\n');
  const ok = lines.filter((line) => line.startsWith('ok  :')).length;
  const bad = lines.filter((line) => line.startsWith('FAIL:'));
  passed += ok;
  failed += bad.length;

  const crashed = run.status !== 0 && bad.length === 0;
  if (bad.length > 0 || crashed) {
    failedFiles.push(file);
    console.log(`FAIL  ${file}  (${ok} passed)`);
    bad.forEach((line) => console.log(`      ${line}`));
    if (crashed) console.log((run.stderr || '').split('\n').slice(0, 8).map((l) => `      ${l}`).join('\n'));
  } else {
    console.log(`ok    ${file}  (${ok} checks)`);
  }
}

console.log(`\n${passed} checks passed, ${failed} failed, ${failedFiles.length} file(s) with problems.`);
process.exit(failedFiles.length > 0 ? 1 : 0);
