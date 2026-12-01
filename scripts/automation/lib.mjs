// Helpers shared by add-conversion-pair.mjs and add-category.mjs.

import { spawnSync } from 'node:child_process';
import readline from 'node:readline';

export const escapeForRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Asks on the terminal and resolves true only for "YES" (any case). */
export async function confirmYes(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) => rl.question(question, resolve));
  rl.close();
  return (answer || '').trim().toUpperCase() === 'YES';
}

/** Runs `npm run lint` in the repo, streaming its output; returns its exit status. */
export function runLint(repoRoot) {
  return spawnSync('npm', ['run', 'lint'], { cwd: repoRoot, stdio: 'inherit' }).status ?? 1;
}
