// Helper for the two guard hooks. Splits a shell command line into the
// separate commands inside it, so that `cd backend && npm i x` is checked
// properly and `git commit -m "remove rm -rf"` is not blocked by mistake.
// It is a simple safety net, not a full shell parser.

const SHELLS = ['bash', 'sh', 'zsh', 'cmd', 'powershell', 'pwsh'];
const WRAPPERS = ['sudo', 'command', 'env', 'nohup', 'time', 'xargs', 'then', 'do', 'else', '{', '}'];

// Returns a list of commands, each one a list of words.
function split(text, powershell) {
  const escape = powershell ? '`' : '\\';
  const separators = powershell ? ';|&()\n\r' : ';|&()`\n\r';

  // Text between <<EOF and EOF is data (such as a commit message), not commands.
  text = text.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, '$3');

  const commands = [];
  let words = [];
  let word = null;
  let quote = null;
  let isRedirectTarget = false;

  const endWord = () => {
    if (word !== null) {
      if (!isRedirectTarget) words.push(word);
      isRedirectTarget = false;
      word = null;
    }
  };
  const endCommand = () => {
    endWord();
    if (words.length > 0) commands.push(words);
    words = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (quote) {
      if (char === quote) quote = null;
      else if (char === escape && quote === '"' && '"\\$`'.includes(text[i + 1])) word += text[++i];
      else word += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      word ??= '';
    } else if (char === escape) {
      const next = text[++i] ?? '';
      if (next !== '\n' && next !== '\r') word = (word ?? '') + next;
    } else if (char === '#' && word === null) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i++;
    } else if (char === '>' || char === '<') {
      // Redirections such as `2>&1` or `> log.txt` are not arguments.
      if (/^\d+$/.test(word ?? '')) word = null;
      endWord();
      while ('<>&'.includes(text[i + 1] ?? ' ')) i++;
      isRedirectTarget = true;
    } else if (separators.includes(char)) {
      endCommand();
    } else if (char === ' ' || char === '\t') {
      endWord();
    } else {
      word = (word ?? '') + char;
    }
  }
  endCommand();
  return commands;
}

// "/usr/bin/RM" and "npm.cmd" become "rm" and "npm".
function programName(word) {
  return word.split(/[\\/]/).pop().toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');
}

function unwrap(words, powershell) {
  let rest = [...words];

  // Skip things that come before the real program: VAR=1, sudo, env, xargs...
  while (rest.length > 0) {
    if (/^\w+=/.test(rest[0])) rest.shift();
    else if (WRAPPERS.includes(rest[0])) {
      rest.shift();
      while (rest[0]?.startsWith('-')) rest.shift();
    } else break;
  }
  if (rest.length === 0) return [];

  const program = programName(rest[0]);
  const args = rest.slice(1);

  // Look inside `bash -c "..."` and friends.
  if (SHELLS.includes(program)) {
    const flag = args.findIndex((arg) => /^(-[a-z]*c|-command|\/c)$/i.test(arg));
    if (flag !== -1) {
      return findCommands(args.slice(flag + 1).join(' '), /^(powershell|pwsh)$/.test(program));
    }
  }

  const found = [{ program, args }];

  // Look inside `find . -exec rm ...`.
  const exec = program === 'find' ? args.findIndex((arg) => /^-exec(dir)?$/.test(arg)) : -1;
  if (exec !== -1) found.push(...unwrap(args.slice(exec + 1), powershell));

  return found;
}

export function findCommands(text, powershell = false) {
  return split(text, powershell).flatMap((words) => unwrap(words, powershell));
}

// Reads the JSON that Claude Code sends to a hook on stdin.
export async function readInput() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  return JSON.parse(raw);
}
