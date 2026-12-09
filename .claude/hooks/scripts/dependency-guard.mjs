// PreToolUse hook (Bash|PowerShell): Claude may not add packages by itself.
// Exit 2 blocks the command and gives Claude the message on stderr.

import { findCommands, readInput } from './parse-command.mjs';

// npm accepts all of these spellings of "install".
const NPM_INSTALL = ['install', 'i', 'add', 'in', 'ins', 'inst', 'insta', 'instal', 'isnt', 'isnta', 'isntal', 'isntall'];

// Options followed by a value, which must not be mistaken for a package name.
const WITH_VALUE = ['--prefix', '-C', '--workspace', '-w', '--registry', '--filter', '-F', '--cwd', '--dir', '--loglevel', '--omit', '--include', '--tag', '--cache'];

function addsPackage({ program, args }) {
  if (!['npm', 'pnpm', 'yarn'].includes(program)) return false;

  const words = [];
  for (let i = 0; i < args.length; i++) {
    // For pnpm, -w means "workspace root" and takes no value.
    if (WITH_VALUE.includes(args[i]) && !(program === 'pnpm' && args[i] === '-w')) i++;
    else if (!args[i].startsWith('-')) words.push(args[i]);
  }
  const [command, ...rest] = words;

  if (program === 'yarn') {
    return command === 'add' || (command === 'global' && rest[0] === 'add') || (command === 'workspace' && rest[1] === 'add');
  }
  if (program === 'pnpm') {
    return command === 'add' || (['install', 'i'].includes(command) && rest.length > 0);
  }
  // npm: a plain "npm install" (no package names) is fine.
  return NPM_INSTALL.includes(command) && rest.length > 0;
}

const input = await readInput();
const commands = findCommands(input.tool_input?.command ?? '', input.tool_name === 'PowerShell');

if (commands.some(addsPackage)) {
  console.error(
    'Blocked: this command adds a package, and this project requires the user to approve that. Do not retry it or work around it. Instead: (1) explain to the user in plain language why the package is needed, (2) confirm that it really exists on npm and check the exact spelling, and (3) ask the USER to run the install command themselves, showing them the command and the folder to run it in.',
  );
  process.exitCode = 2;
}
