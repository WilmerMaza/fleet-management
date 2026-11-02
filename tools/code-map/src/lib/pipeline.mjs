/**
 * Pipeline de indexación: bootstrap, update, validate, report, clean-cache.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  SCHEMA_VERSION,
  GENERATOR_VERSION,
  resolvePaths,
  computeConfigFingerprint,
  hashFile,
  hashText,
  toPosix,
} from './config.mjs';
import {
  ensureDir,
  walkRepo,
  writeJsonAtomic,
  writeAtomic,
  readJsonIfExists,
  removeDirContents,
} from './fs-utils.mjs';
import { classifyFile } from './classify.mjs';
import { createTsProgram, analyzeProgram, analyzeFileText } from './ts-analyzer.mjs';
import { analyzeRoutesFile, discoverRouteFiles } from './routes-analyzer.mjs';
import { buildGraph, findImportCycles } from './graph.mjs';
import { getGitMeta } from './git-meta.mjs';
import { validateArtifacts, validatePublished } from './validate.mjs';
import { writeDocs } from './docs-writer.mjs';

function nowIso() {
  return new Date().toISOString();
}

function readPackage(repoRoot) {
  const p = path.join(repoRoot, 'package.json');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function angularVersions(pkg) {
  return {
    angularVersion: pkg.dependencies?.['@angular/core'] ?? 'unknown',
    typescriptVersion: pkg.devDependencies?.typescript ?? 'unknown',
    vitestVersion: pkg.devDependencies?.vitest ?? 'unknown',
  };
}

function isAnalyzableTs(rel) {
  return rel.startsWith('src/') && rel.endsWith('.ts');
}

/**
 * Construye artefactos a partir del estado del repo.
 */
export function buildIndex(repoRoot, { mode = 'full', previous = null } = {}) {
  const started = Date.now();
  const timings = {};
  const paths = resolvePaths(repoRoot);
  const configFp = computeConfigFingerprint(repoRoot);
  const git = getGitMeta(repoRoot);
  const pkg = readPackage(repoRoot);

  // ¿Forzar full?
  let effectiveMode = mode;
  if (
    mode === 'incremental' &&
    (!previous?.manifest ||
      previous.manifest.schemaVersion !== SCHEMA_VERSION ||
      previous.manifest.generatorVersion !== GENERATOR_VERSION ||
      previous.manifest.configFingerprint !== configFp ||
      previous.corrupt)
  ) {
    effectiveMode = 'full';
  }

  // Inventario
  const tInv = Date.now();
  const walked = walkRepo(repoRoot);
  timings.inventoryMs = Date.now() - tInv;

  const fileFingerprints = {};
  const fileRecords = [];
  for (const f of walked) {
    // Solo hashear fuentes relevantes + configs; assets grandes: size+mtime proxy
    let contentHash;
    if (
      f.path.endsWith('.ts') ||
      f.path.endsWith('.html') ||
      f.path.endsWith('.scss') ||
      f.path.endsWith('.css') ||
      f.path.endsWith('.json') ||
      f.path.endsWith('.md')
    ) {
      contentHash = hashFile(f.abs);
    } else {
      contentHash = hashText(`${f.size}:${fs.statSync(f.abs).mtimeMs}`);
    }
    fileFingerprints[f.path] = contentHash;
    const cls = classifyFile(f.path);
    fileRecords.push({
      path: f.path,
      kind: cls.kind,
      layer: cls.layer,
      feature: cls.feature,
      classification: cls.classification,
      size: f.size,
      contentHash,
      analysisStatus: isAnalyzableTs(f.path) ? 'pending' : 'skipped',
    });
  }

  // Diff incremental
  const prevFp = previous?.manifest?.fileFingerprints ?? {};
  const added = [];
  const modified = [];
  const removed = [];
  if (effectiveMode === 'incremental') {
    for (const [p, h] of Object.entries(fileFingerprints)) {
      if (!(p in prevFp)) added.push(p);
      else if (prevFp[p] !== h) modified.push(p);
    }
    for (const p of Object.keys(prevFp)) {
      if (!(p in fileFingerprints)) removed.push(p);
    }
  }

  // Program TS
  const tProg = Date.now();
  const { program, error: programError } = createTsProgram(repoRoot, paths.tsconfigApp);
  timings.programMs = Date.now() - tProg;

  const analysisByFile = new Map();
  const tAn = Date.now();

  if (program) {
    const full = analyzeProgram(program, repoRoot);
    for (const [k, v] of full) analysisByFile.set(k, v);
  } else if (effectiveMode === 'full') {
    // Fallback: analizar archivos ts uno a uno
    for (const f of fileRecords.filter((x) => isAnalyzableTs(x.path))) {
      const text = fs.readFileSync(path.join(repoRoot, f.path), 'utf8');
      analysisByFile.set(f.path, analyzeFileText(f.path, text, repoRoot));
    }
  }

  // Incremental: reutilizar análisis previos para archivos no tocados
  if (effectiveMode === 'incremental' && previous?.analysisCache) {
    for (const [file, analysis] of Object.entries(previous.analysisCache)) {
      if (removed.includes(file)) continue;
      if (added.includes(file) || modified.includes(file)) continue;
      if (!analysisByFile.has(file) && analysis) analysisByFile.set(file, analysis);
    }
    // Reanalizar added/modified si no vinieron del program
    for (const file of [...added, ...modified]) {
      if (!isAnalyzableTs(file)) continue;
      const abs = path.join(repoRoot, file);
      if (!fs.existsSync(abs)) continue;
      const text = fs.readFileSync(abs, 'utf8');
      analysisByFile.set(file, analyzeFileText(file, text, repoRoot));
    }
  }

  timings.analyzeMs = Date.now() - tAn;

  // Marcar estado de análisis en files
  for (const rec of fileRecords) {
    if (analysisByFile.has(rec.path)) {
      rec.analysisStatus = 'analyzed';
      const an = analysisByFile.get(rec.path);
      rec.symbolCount = an.symbols.length;
      rec.hints = an.hints;
    } else if (isAnalyzableTs(rec.path)) {
      rec.analysisStatus = programError ? 'error' : 'not_in_program';
    }
  }

  // Rutas
  const tRoutes = Date.now();
  const routeFiles = discoverRouteFiles(repoRoot);
  const allRoutes = [];
  const routeRelations = [];
  for (const rf of routeFiles) {
    const { routes, relations } = analyzeRoutesFile(rf, repoRoot);
    allRoutes.push(...routes);
    routeRelations.push(...relations);
  }
  timings.routesMs = Date.now() - tRoutes;

  // Agregar relaciones / símbolos / imports
  const allSymbols = [];
  const allImports = [];
  const allRelations = [...routeRelations];
  const allInjects = [];
  let components = 0;
  let injectables = 0;

  for (const [file, an] of analysisByFile) {
    allSymbols.push(
      ...an.symbols.map((s) => ({
        ...s,
        feature: classifyFile(file).feature,
        module: classifyFile(file).layer,
      })),
    );
    allImports.push(...an.imports);
    allRelations.push(...an.relations);
    allInjects.push(...an.injects);
    components += an.angular.components.length;
    injectables += an.angular.injectables.length;
  }

  // references_type ligera: imports typeOnly
  for (const im of allImports) {
    if (im.typeOnly && im.resolved) {
      allRelations.push({
        type: 'references_type',
        from: im.from,
        to: im.resolved,
        evidence: `import type from '${im.moduleSpecifier}'`,
        confidence: 'high',
      });
    }
  }

  const graph = buildGraph(
    allRelations,
    fileRecords.map((f) => f.path),
    { schemaVersion: SCHEMA_VERSION },
  );
  const cycles = findImportCycles(graph);

  const endpointCount = allRelations.filter((r) => r.type === 'consumes_endpoint').length;

  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    generatorVersion: GENERATOR_VERSION,
    generatedAt: nowIso(),
    mode: effectiveMode,
    git: {
      branch: git.branch,
      commit: git.commit,
      hasUncommittedChanges: git.hasUncommittedChanges,
    },
    configFingerprint: configFp,
    fileFingerprints,
    coverage: {
      inventoriedFiles: fileRecords.length,
      analyzedTsFiles: analysisByFile.size,
      symbols: allSymbols.length,
      imports: allImports.length,
      relations: allRelations.length,
      routes: allRoutes.length,
      components,
      injectables,
      importCycles: cycles.length,
      endpointRelations: endpointCount,
    },
    validation: { pending: true },
    diff:
      effectiveMode === 'incremental'
        ? {
            added: added.length,
            modified: modified.length,
            removed: removed.length,
            addedFiles: added.slice(0, 100),
            modifiedFiles: modified.slice(0, 100),
            removedFiles: removed.slice(0, 100),
          }
        : { fullRebuild: true },
    programError: programError ?? null,
  };

  const filesJson = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: manifest.generatedAt,
    files: fileRecords,
  };
  const symbolsJson = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: manifest.generatedAt,
    symbols: allSymbols,
  };
  const importsJson = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: manifest.generatedAt,
    imports: allImports,
  };
  const routesJson = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: manifest.generatedAt,
    routes: allRoutes,
  };

  const limitations = [
    'El índice es análisis estático: un import no prueba uso en runtime.',
    'inject(Token) registra el token textual; la resolución al provider concreto puede requerir lectura de provideDataAccess.',
    'No se ejecuta el compilador Angular completo (plantillas HTML no se type-checkean aquí).',
    'consumes_endpoint solo captura literales en llamadas get/post/…; los mocks no generan endpoints.',
    'NgModules: ninguno detectado (Angular 22 standalone).',
    'loadComponent por identificador (p. ej. loadModulePlaceholder) se marca lazy con destino no resuelto a archivo.',
    'Interceptores HTTP: carpeta core/interceptors puede estar vacía; no inventar interceptores ausentes.',
    programError ? `Program TS: ${programError}` : null,
  ].filter(Boolean);

  const artifactSet = {
    manifest,
    files: filesJson,
    symbols: symbolsJson,
    imports: importsJson,
    routes: routesJson,
    graph,
  };

  const validation = validateArtifacts(artifactSet);
  manifest.validation = {
    pending: false,
    ok: validation.ok,
    errors: validation.errors,
    warnings: validation.warnings,
  };

  timings.totalMs = Date.now() - started;

  // Cache de análisis para incremental (sin código fuente completo)
  const analysisCache = {};
  for (const [file, an] of analysisByFile) {
    analysisCache[file] = an;
  }

  return {
    ok: validation.ok,
    effectiveMode,
    paths,
    artifactSet,
    validation,
    cycles,
    timings,
    limitations,
    packageInfo: pkg,
    angularInfo: angularVersions(pkg),
    analysisInjects: allInjects,
    endpointCount,
    analysisCache,
    git,
    diff: { added, modified, removed },
  };
}

/**
 * Publica artefactos solo si pasan validación (escritura atómica).
 */
export function publishIndex(result, { writeDocumentation = true } = {}) {
  const tWrite = Date.now();
  if (!result.ok) {
    // Escribe staging fallido en cache para diagnóstico, no reemplaza published
    ensureDir(result.paths.cacheDir);
    writeJsonAtomic(
      path.join(result.paths.cacheDir, 'last-failed-validation.json'),
      result.validation,
    );
    return {
      published: false,
      reason: 'validation_failed',
      validation: result.validation,
    };
  }

  ensureDir(result.paths.generatedDir);
  ensureDir(result.paths.cacheDir);

  const staging = path.join(result.paths.cacheDir, 'staging');
  ensureDir(staging);
  removeDirContents(staging);

  const { artifactSet } = result;
  writeJsonAtomic(path.join(staging, 'manifest.json'), artifactSet.manifest);
  writeJsonAtomic(path.join(staging, 'files.json'), artifactSet.files);
  writeJsonAtomic(path.join(staging, 'symbols.json'), artifactSet.symbols);
  writeJsonAtomic(path.join(staging, 'imports.json'), artifactSet.imports);
  writeJsonAtomic(path.join(staging, 'routes.json'), artifactSet.routes);
  writeJsonAtomic(path.join(staging, 'graph.json'), artifactSet.graph);
  writeJsonAtomic(path.join(staging, 'cycles.json'), {
    schemaVersion: SCHEMA_VERSION,
    cycles: result.cycles,
  });

  // Promover staging → generated
  for (const name of [
    'manifest.json',
    'files.json',
    'symbols.json',
    'imports.json',
    'routes.json',
    'graph.json',
    'cycles.json',
  ]) {
    const from = path.join(staging, name);
    const to = path.join(result.paths.generatedDir, name);
    fs.copyFileSync(from, to);
  }

  // Cache análisis
  writeJsonAtomic(path.join(result.paths.cacheDir, 'analysis-cache.json'), {
    schemaVersion: SCHEMA_VERSION,
    generatorVersion: GENERATOR_VERSION,
    configFingerprint: artifactSet.manifest.configFingerprint,
    analysis: result.analysisCache,
  });

  let docsWritten = [];
  if (writeDocumentation) {
    docsWritten = writeDocs(result.paths.outputDir, {
      packageInfo: result.packageInfo,
      angularInfo: result.angularInfo,
      files: artifactSet.files,
      symbols: artifactSet.symbols,
      imports: artifactSet.imports,
      routes: artifactSet.routes,
      graph: artifactSet.graph,
      cycles: result.cycles,
      manifest: artifactSet.manifest,
      timings: { ...result.timings, writeMs: Date.now() - tWrite },
      validation: result.validation,
      limitations: result.limitations,
      analysisInjects: result.analysisInjects,
      endpointCount: result.endpointCount,
    });
  }

  result.timings.writeMs = Date.now() - tWrite;
  return { published: true, docsWritten, timings: result.timings };
}

export function loadPrevious(repoRoot) {
  const paths = resolvePaths(repoRoot);
  const published = validatePublished(paths.generatedDir);
  const cache = readJsonIfExists(path.join(paths.cacheDir, 'analysis-cache.json'));
  return {
    manifest: published.artifacts?.manifest ?? null,
    corrupt:
      Boolean(published.corrupt) ||
      (!published.ok && published.errors?.some((e) => e.includes('corrupto'))),
    validation: published,
    analysisCache: cache?.analysis ?? null,
  };
}

export function runBootstrap(repoRoot) {
  const result = buildIndex(repoRoot, { mode: 'full' });
  const pub = publishIndex(result);
  return { command: 'bootstrap', result, publish: pub };
}

export function runUpdate(repoRoot) {
  const previous = loadPrevious(repoRoot);
  const result = buildIndex(repoRoot, { mode: 'incremental', previous });
  const pub = publishIndex(result);
  return { command: 'update', result, publish: pub, previous };
}

export function runValidate(repoRoot) {
  const paths = resolvePaths(repoRoot);
  const published = validatePublished(paths.generatedDir);
  const configFp = computeConfigFingerprint(repoRoot);
  const staleConfig =
    published.artifacts?.manifest && published.artifacts.manifest.configFingerprint !== configFp;

  return {
    command: 'validate',
    ...published,
    staleConfig,
    schemaExpected: SCHEMA_VERSION,
    generatorExpected: GENERATOR_VERSION,
  };
}

export function runReport(repoRoot) {
  const paths = resolvePaths(repoRoot);
  const v = runValidate(repoRoot);
  const manifest = readJsonIfExists(path.join(paths.generatedDir, 'manifest.json'));
  const cycles = readJsonIfExists(path.join(paths.generatedDir, 'cycles.json'));
  // No incluir artifacts completos en el informe (evita volcar graph/imports al CLI)
  const { artifacts: _omit, ...validationSummary } = v;
  return {
    command: 'report',
    validation: validationSummary,
    coverage: manifest?.coverage ?? null,
    generatedAt: manifest?.generatedAt ?? null,
    mode: manifest?.mode ?? null,
    cycles: cycles?.cycles?.length ?? null,
    git: manifest?.git ?? null,
    indexPath: 'docs/codebase/INDEX.md',
  };
}

export function runCleanCache(repoRoot) {
  const paths = resolvePaths(repoRoot);
  if (!fs.existsSync(paths.cacheDir)) {
    return { command: 'clean-cache', removed: 0, path: paths.cacheDir };
  }
  const removed = removeDirContents(paths.cacheDir);
  return {
    command: 'clean-cache',
    removed,
    path: toPosix(path.relative(repoRoot, paths.cacheDir)),
  };
}
