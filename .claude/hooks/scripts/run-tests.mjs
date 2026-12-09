// Helper for the two test hooks: runs `npm test` and shortens the output.

import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const MAX_FAILURES = 5;
const TIMEOUT_MS = 90_000;

// Returns null if the tests pass (or there are none), otherwise a short summary.
export function runTests(backendDir) {
  const packageFile = path.join(backendDir, 'package.json');
  if (!existsSync(packageFile)) return null;
  if (!JSON.parse(readFileSync(packageFile, 'utf8')).scripts?.test) return null;

  try {
    execSync('npm test', {
      cwd: backendDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024,
      env: {
        ...process.env,
        // "tap" is a plain, predictable output format that is easy to read here.
        NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --test-reporter=tap`.trim(),
        FORCE_COLOR: '0',
      },
    });
    return null;
  } catch (error) {
    if (error.code === 'ETIMEDOUT') {
      return `npm test did not finish within ${TIMEOUT_MS / 1000} seconds. Something may be keeping it running, such as app.listen() in app.js.`;
    }
    return summarize(`${error.stdout ?? ''}\n${error.stderr ?? ''}`);
  }
}

function shorten(text) {
  return text.length > 200 ? `${text.slice(0, 200)}...` : text;
}

function summarize(output) {
  const lines = output.split(/\r?\n/);
  const failures = [];

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^\s*not ok \d+ - (.*)$/);
    if (!match || /# (SKIP|TODO)/.test(match[1])) continue;

    // The details of a failure are the indented block up to the "..." line.
    const block = [];
    for (let j = i + 1; j < lines.length && lines[j].trim() !== '...'; j++) {
      block.push(lines[j].trim());
    }
    if (block.includes("failureType: 'subtestsFailed'")) continue;

    const value = (key) => {
      const at = block.findIndex((line) => line.startsWith(`${key}:`));
      if (at === -1) return '';
      const text = block[at].slice(key.length + 1).trim();
      // "|-" means the value starts on the following lines.
      const full = text.startsWith('|') ? (block.slice(at + 1).find(Boolean) ?? '') : text;
      return full.replace(/^'(.*)'$/, '$1');
    };

    let detail = value('error');
    if (value('expected')) detail += ` (expected ${value('expected')}, got ${value('actual')})`;
    failures.push(`- ${match[1]}: ${shorten(detail)}`);
  }

  // A crash (such as a syntax error) is reported in comment lines.
  const crash = lines.find((line) => /^# .*(Error|ERR_)/.test(line));
  if (crash) failures.push(`- ${shorten(crash.slice(2).trim())}`);

  if (failures.length === 0) {
    return lines.filter((line) => line.trim()).slice(-8).map(shorten).join('\n');
  }

  const total = output.match(/^# fail (\d+)/m)?.[1];
  const more = failures.length > MAX_FAILURES ? `\n(and ${failures.length - MAX_FAILURES} more)` : '';
  const header = total ? `${total} test(s) failed:\n` : '';
  return header + failures.slice(0, MAX_FAILURES).join('\n') + more;
}

export const ADVICE =
  'Fix the app code if it is wrong. Never delete, skip or weaken a test to make it pass: if a test looks wrong, explain why and ask the user. A test named "BUG: ..." was left failing on purpose, so report it instead of changing it. If you are only allowed to edit tests, report the failure and do not touch app code. Run `npm test` in backend/ for the full output.';
