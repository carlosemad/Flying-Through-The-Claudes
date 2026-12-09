// PreToolUse hook (Edit|Write|NotebookEdit|Bash|PowerShell): keeps
// .claude/agents/test-writer.md read-only. Reading it is fine; changing it is blocked.
// Exit 2 blocks the tool call and gives Claude the message on stderr.

import path from 'node:path';
import { findCommands, readInput } from './parse-command.mjs';

const PROTECTED_SUFFIX = '.claude/agents/test-writer.md';
const FILE_NAME = /test-writer\.md/i;

// Commands that only read. Any other command that names the file is blocked.
const READ_ONLY = [
  'cat', 'type', 'head', 'tail', 'less', 'more', 'ls', 'dir', 'wc', 'stat', 'file',
  'grep', 'rg', 'findstr', 'select-string', 'sls',
  'get-content', 'gc', 'get-item', 'gi', 'get-childitem', 'gci', 'test-path',
];

const MESSAGE =
  'Blocked: .claude/agents/test-writer.md is read-only in this project. You may read it, but do not change, move, copy over or delete it, and do not work around this block. If it really needs to change, tell the user and let them do it.';

function block() {
  console.error(MESSAGE);
  process.exit(2);
}

const input = await readInput();
const tool = input.tool_name;
const toolInput = input.tool_input ?? {};

if (tool === 'Edit' || tool === 'Write' || tool === 'NotebookEdit') {
  const given = toolInput.file_path ?? toolInput.notebook_path ?? '';
  const full = path.resolve(input.cwd ?? process.cwd(), given).replaceAll('\\', '/').toLowerCase();
  if (full.endsWith(PROTECTED_SUFFIX)) block();
} else if (tool === 'Bash' || tool === 'PowerShell') {
  const text = toolInput.command ?? '';

  if (FILE_NAME.test(text)) {
    // A redirect such as `echo x > test-writer.md` or `>> ...test-writer.md`.
    if (/>\s*['"]?[^\s;|&'"]*test-writer\.md/i.test(text)) block();

    const powershell = tool === 'PowerShell';
    for (const { program, args } of findCommands(text, powershell)) {
      if (args.some((arg) => FILE_NAME.test(arg)) && !READ_ONLY.includes(program)) block();
    }
  }
}
