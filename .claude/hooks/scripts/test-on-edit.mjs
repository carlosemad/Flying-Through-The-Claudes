// PostToolUse hook (Edit|Write): after a backend .js file changes, run the tests.
// Exit 2 sends the message on stderr to Claude. Exit 0 with no output is silent.

import path from 'node:path';
import { readInput } from './parse-command.mjs';
import { runTests, ADVICE } from './run-tests.mjs';

const input = await readInput();
const filePath = input.tool_input?.file_path;
const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd;
const backendDir = path.join(projectDir, 'backend');

// Where is the edited file, seen from backend/? A path starting ".." is outside it.
const inside = filePath ? path.relative(backendDir, path.resolve(projectDir, filePath)) : '..';
const isBackendJs =
  inside.endsWith('.js') &&
  !inside.startsWith('..') &&
  !path.isAbsolute(inside) &&
  !inside.split(path.sep).includes('node_modules');

if (isBackendJs) {
  const failures = runTests(backendDir);
  if (failures) {
    console.error(`Backend tests fail after editing ${path.basename(filePath)}.\n${failures}\n\n${ADVICE}`);
    process.exitCode = 2;
  }
}
