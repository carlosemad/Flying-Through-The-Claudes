// PreToolUse hook (Bash|PowerShell): block commands that destroy work.
// Exit 2 blocks the command and gives Claude the message on stderr.

import { findCommands, readInput } from './parse-command.mjs';

// True if a short option group such as -rf or -fdx contains the letter.
const hasLetter = (args, letter) => args.some((arg) => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter));

function checkRemove(args) {
  // Everything after "--" is a file name, not an option.
  const end = args.indexOf('--');
  const options = end === -1 ? args : args.slice(0, end);

  // PowerShell spells these -Recurse and -Force (or shorter).
  const psRecurse = options.some((arg) => /^-(r|rec|recu|recur|recurs|recurse)$/i.test(arg));
  const psForce = options.some((arg) => /^-(fo|for|forc|force)$/i.test(arg));
  const short = options.filter((arg) => !/^-(recurse|force)$/i.test(arg));

  const recursive = psRecurse || options.includes('--recursive') || hasLetter(short, 'r') || hasLetter(short, 'R');
  const force = psForce || options.includes('--force') || hasLetter(short, 'f');

  if (recursive && force) {
    return 'it deletes whole folders without asking, and there is no undo. Delete specific files instead, or ask the user to run it.';
  }
  return null;
}

function checkGit(args) {
  // Skip options that come before the subcommand, such as `git -C backend`.
  let i = 0;
  while (args[i]?.startsWith('-')) {
    i += ['-C', '-c', '--git-dir', '--work-tree', '--namespace'].includes(args[i]) ? 2 : 1;
  }
  const command = args[i];
  const rest = args.slice(i + 1);

  // "+branch" is another way to write a forced push.
  if (command === 'push' && (rest.includes('--force') || hasLetter(rest, 'f') || rest.some((arg) => arg.startsWith('+')))) {
    return 'a forced push can erase commits on the remote, including other people\'s. Push normally, or ask the user.';
  }
  if (command === 'reset' && rest.includes('--hard')) {
    return 'git reset --hard throws away all uncommitted changes for good. Use git stash to set them aside, or ask the user.';
  }
  const dryRun = rest.includes('--dry-run') || hasLetter(rest, 'n');
  if (command === 'clean' && !dryRun && (rest.includes('--force') || hasLetter(rest, 'f'))) {
    return 'git clean -f permanently deletes files git is not tracking, such as new code. Preview with git clean -n, or ask the user.';
  }
  return null;
}

const input = await readInput();
const powershell = input.tool_name === 'PowerShell';
const removers = powershell ? ['rm', 'remove-item', 'ri', 'rmdir', 'rd', 'del', 'erase'] : ['rm'];

for (const { program, args } of findCommands(input.tool_input?.command ?? '', powershell)) {
  let reason = null;
  if (removers.includes(program)) reason = checkRemove(args);
  if (program === 'git') reason = checkGit(args);

  if (reason) {
    console.error(`Blocked: ${reason} Do not work around this block.`);
    process.exitCode = 2;
    break;
  }
}
