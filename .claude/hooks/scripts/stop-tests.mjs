// Stop hook: when Claude is about to finish, run the backend tests.
// Exit 2 keeps Claude working and gives it the message on stderr.

import path from 'node:path';
import { readInput } from './parse-command.mjs';
import { runTests, ADVICE } from './run-tests.mjs';

const input = await readInput();

// true means Claude is already continuing because of a Stop hook.
// Letting it stop now is what prevents an endless loop.
if (!input.stop_hook_active) {
  const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd;
  const failures = runTests(path.join(projectDir, 'backend'));
  if (failures) {
    console.error(`Before you finish: the backend tests fail.\n${failures}\n\n${ADVICE}`);
    process.exitCode = 2;
  }
}
