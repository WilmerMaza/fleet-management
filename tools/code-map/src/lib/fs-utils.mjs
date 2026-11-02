/**
 * Utilidades de filesystem: recorrido seguro, escritura atómica y gitignore.
 */

import fs from 'node:fs';
import path from 'node:path';
import { EXCLUDE_DIR_NAMES, EXCLUDE_FILE_GLOBS, toPosix } from './config.mjs';

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

/**
 * Escritura atómica: escribe a temporal en el mismo directorio y renombra.
 */
export function writeAtomic(filePath, content) {
  ensureDir(path.dirname(filePath));
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

export function writeJsonAtomic(filePath, data) {
  writeAtomic(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

export function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Carga patrones simples de .gitignore (líneas no comentadas).
 * Suficiente para exclusiones locales; no pretende ser un parser completo.
 */
export function loadGitignorePatterns(repoRoot) {
  const gi = path.join(repoRoot, '.gitignore');
  if (!fs.existsSync(gi)) return [];
  return fs
    .readFileSync(gi, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.replace(/^\//, ''));
}

function matchesGitignore(relPosix, patterns) {
  for (const p of patterns) {
    if (!p) continue;
    // Patrones de directorio
    if (p.endsWith('/')) {
      const dir = p.slice(0, -1);
      if (relPosix === dir || relPosix.startsWith(`${dir}/`)) return true;
      continue;
    }
    if (p.startsWith('*') && !p.includes('/')) {
      const suffix = p.slice(1);
      if (
        relPosix.endsWith(suffix) ||
        path.basename(relPosix).endsWith(suffix.replace(/^\*/, ''))
      ) {
        // "*.launch" style
        const ext = p.replace('*', '');
        if (relPosix.endsWith(ext)) return true;
      }
    }
    if (relPosix === p || relPosix.startsWith(`${p}/`)) return true;
    if (p.includes('*')) {
      const re = new RegExp(
        `^${p
          .replace(/[.+^${}()|[\]\\]/g, '\\$&')
          .replace(/\*\*/g, '.*')
          .replace(/\*/g, '[^/]*')}$`,
      );
      if (re.test(relPosix) || re.test(path.basename(relPosix))) return true;
    }
  }
  return false;
}

function isExcludedFile(relPosix) {
  return EXCLUDE_FILE_GLOBS.some((re) => re.test(relPosix) || re.test(path.basename(relPosix)));
}

/**
 * Recorre el repositorio respetando exclusiones y evitando salir por symlinks.
 * @returns {{ path: string, abs: string, size: number }[]}
 */
export function walkRepo(repoRoot, { includeDocsCodebaseGenerated = false } = {}) {
  const patterns = loadGitignorePatterns(repoRoot);
  const rootReal = fs.realpathSync(repoRoot);
  const results = [];

  function walk(absDir) {
    let entries;
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const ent of entries) {
      const abs = path.join(absDir, ent.name);
      let real;
      try {
        real = fs.realpathSync(abs);
      } catch {
        continue;
      }
      // Evitar escapar del repo por symlinks
      if (!real.startsWith(rootReal + path.sep) && real !== rootReal) continue;

      const rel = toPosix(path.relative(repoRoot, abs));

      if (ent.isDirectory() || (ent.isSymbolicLink() && fs.statSync(abs).isDirectory())) {
        if (EXCLUDE_DIR_NAMES.has(ent.name)) continue;
        // El mapa no se inventaría a sí mismo (evita no-determinismo tras publicar docs)
        if (rel === 'docs/codebase' || rel.startsWith('docs/codebase/')) continue;
        if (matchesGitignore(rel, patterns)) continue;
        walk(abs);
        continue;
      }

      if (!ent.isFile() && !(ent.isSymbolicLink() && fs.statSync(abs).isFile())) continue;
      if (isExcludedFile(rel) || matchesGitignore(rel, patterns)) continue;
      if (rel === 'docs/codebase' || rel.startsWith('docs/codebase/')) continue;

      const st = fs.statSync(abs);
      results.push({ path: rel, abs, size: st.size });
    }
  }

  walk(repoRoot);
  results.sort((a, b) => a.path.localeCompare(b.path));
  return results;
}

export function fileExists(p) {
  return fs.existsSync(p);
}

export function removeDirContents(dir) {
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name);
    fs.rmSync(abs, { recursive: true, force: true });
    n += 1;
  }
  return n;
}
