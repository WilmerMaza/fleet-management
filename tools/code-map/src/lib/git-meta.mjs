/**
 * Metadatos Git complementarios (no son la única fuente de verdad).
 */

import { execFileSync } from 'node:child_process';

function git(repoRoot, args) {
  try {
    return execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return null;
  }
}

export function getGitMeta(repoRoot) {
  const branch = git(repoRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const commit = git(repoRoot, ['rev-parse', 'HEAD']);
  const dirty = git(repoRoot, ['status', '--porcelain']);
  const untracked = dirty
    ? dirty
        .split('\n')
        .filter((l) => l.startsWith('??'))
        .map((l) => l.slice(3).trim())
    : [];
  const modified = dirty
    ? dirty
        .split('\n')
        .filter((l) => l && !l.startsWith('??'))
        .map((l) => l.slice(3).trim().split(' -> ').pop())
    : [];

  return {
    available: Boolean(branch || commit),
    branch: branch || null,
    commit: commit || null,
    hasUncommittedChanges: Boolean(dirty),
    untrackedFiles: untracked,
    modifiedFiles: modified,
  };
}
