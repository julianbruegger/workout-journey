import { execFileSync } from 'node:child_process';

function git(...args) {
  return execFileSync('git', args, { input: '', encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] });
}

function head() {
  try { return git('rev-parse', '--verify', '--quiet', 'HEAD').trim(); }
  catch (error) { if (error.status === 1) return ''; throw error; }
}

const mode = process.argv[2];
if (mode && !['--staged', '--ci'].includes(mode)) throw Error('Expected --staged or --ci');
const ci = mode === '--ci';
let base = ci ? process.env.BASE_SHA : head();
if (ci && !/^[a-f0-9]{40}$/.test(base)) throw Error('Missing or invalid BASE_SHA');
if (!base || /^0+$/.test(base)) base = git('hash-object', '-t', 'tree', '--stdin').trim();
const range = mode === '--staged' ? ['--cached', base] : ci ? [base, 'HEAD'] : [base];
const diff = (...args) => git('diff', '--no-renames', ...args, ...range, '--');
const files = diff('--name-only', '-z').split('\0');
if (!mode) files.push(...git('ls-files', '--others', '--exclude-standard', '-z').split('\0'));
const changed = files.filter(file => file && !file.endsWith('.md'));
if (!changed.length) {
  console.log('No implementation or configuration changes.');
} else {
  const { readFileSync } = await import('node:fs');
  const untracked = file => !mode && !!git('ls-files', '--others', '--exclude-standard', '--', file).trim();
  const patch = file => git('diff', '--no-color', '--no-renames', '-U0', ...range, '--', file);
  function additions(file) {
    if (untracked(file)) {
      return readFileSync(file, 'utf8');
    }
    return patch(file)
      .split('\n').filter(line => line.startsWith('+') && !line.startsWith('+++'))
      .map(line => line.slice(1)).join('\n');
  }
  function hasEntry() {
    const file = 'CHANGELOG.md';
    if (!files.includes(file)) return false;
    const fresh = untracked(file);
    const added = new Set();
    if (!fresh) {
      // Zero-context hunk headers give the exact line numbers in the new file.
      for (const [, start, count = '1'] of patch(file).matchAll(/^@@ -[\d,]+ \+(\d+)(?:,(\d+))? @@/gm)) {
        for (let i = 0; i < Number(count); i++) added.add(Number(start) + i);
      }
      if (!added.size) return false;
    }
    // Check headings in the same snapshot as the diff, even with unstaged edits.
    const body = !mode ? readFileSync(file, 'utf8') : git('show', (ci ? 'HEAD:' : ':') + file);
    let unreleased = false;
    return body.split(/\r?\n/).some((line, index) => {
      if (/^#{1,2}\s/.test(line)) unreleased = /^##\s+(?:Unreleased|\[Unreleased\])\s*$/i.test(line);
      return unreleased && (fresh || added.has(index + 1)) && /^[-*+]\s+\S/.test(line);
    });
  }
  const entry = hasEntry();
  const guide = files.some(file => /^docs\/.+\.md$/.test(file) &&
    !['docs/status.md', 'docs/plan.md'].includes(file) && /\S/.test(additions(file)));
  if (!guide) {
    console.error('Update a topic guide under docs/ with what was built, decisions and verification.');
    process.exitCode = 1;
  }
  if (!entry) {
    console.error('Add a bullet under Unreleased in CHANGELOG.md for these changes:');
    console.error(changed.join('\n'));
    process.exitCode = 1;
  } else if (guide) console.log('Changelog and topic updates found. Review decisions and verification.');
}
