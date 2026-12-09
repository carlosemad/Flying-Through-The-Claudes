// Notification hook: get your attention when Claude needs input.
// It must never break the session, so every problem is ignored.

import { spawnSync } from 'node:child_process';
import { readInput } from './parse-command.mjs';

const TITLE = 'Claude Code';
const TEXT = 'Claude needs your input';

// For each operating system: commands to try, in order, until one works.
// The text is fixed on purpose: nothing from the input is put into a command.
const OPTIONS = {
  darwin: [
    ['osascript', ['-e', `display notification "${TEXT}" with title "${TITLE}" sound name "Glass"`]],
    ['afplay', ['/System/Library/Sounds/Glass.aiff']],
  ],
  linux: [
    ['notify-send', [TITLE, TEXT]],
    ['paplay', ['/usr/share/sounds/freedesktop/stereo/message.oga']],
  ],
  win32: [
    ['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '[System.Media.SystemSounds]::Asterisk.Play(); Start-Sleep -Milliseconds 800']],
  ],
};

try {
  await readInput();
  for (const [command, args] of OPTIONS[process.platform] ?? []) {
    const result = spawnSync(command, args, { stdio: 'ignore', timeout: 4000 });
    if (result.status === 0) break;
  }
} catch {
  // Stay silent: a missing notification is not worth an error.
}
