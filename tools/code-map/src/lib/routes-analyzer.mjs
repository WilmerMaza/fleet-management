/**
 * Extracción de rutas Angular desde archivos de configuración.
 *
 * Usa AST + heurísticas sobre `path`, `loadComponent`, `canActivate`,
 * `canDeactivate`, `data` y `children`. Solo registra relaciones con evidencia.
 */

import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { toPosix } from './config.mjs';
import { resolveModulePath } from './ts-analyzer.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

function getProp(obj, name) {
  if (!obj || !ts.isObjectLiteralExpression(obj)) return null;
  for (const p of obj.properties) {
    if (!ts.isPropertyAssignment(p)) continue;
    if ((p.name?.getText?.() ?? '') === name) return p.initializer;
  }
  return null;
}

function asString(node) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return null;
}

function asIdentifierList(node) {
  if (!node) return [];
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((e) => e.getText()).filter(Boolean);
  }
  return [];
}

/**
 * Extrae el módulo de un `loadComponent: () => import('...').then(...)`
 * o un identificador (`loadModulePlaceholder`).
 */
function extractLoadComponent(node, fromFileAbs, repoRoot) {
  if (!node) {
    return {
      lazy: false,
      moduleSpecifier: null,
      resolved: null,
      symbol: null,
      loaderKind: null,
      raw: null,
    };
  }
  const raw = node.getText();
  let moduleSpec = null;
  let symbol = null;

  if (ts.isIdentifier(node)) {
    return {
      lazy: true,
      moduleSpecifier: null,
      resolved: null,
      symbol: node.text,
      loaderKind: 'identifier',
      raw: raw.slice(0, 200),
      confidence: 'medium',
      note: 'loadComponent apunta a un identificador; resolver destino en el archivo de rutas.',
    };
  }

  function visit(n) {
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const arg = n.arguments[0];
      if (arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) {
        moduleSpec = arg.text;
      }
    }
    if (
      ts.isPropertyAccessExpression(n) &&
      ts.isIdentifier(n.name) &&
      ts.isIdentifier(n.expression) &&
      n.expression.text === 'm'
    ) {
      symbol = n.name.text;
    }
    ts.forEachChild(n, visit);
  }
  visit(node);

  let resolved = null;
  if (moduleSpec) {
    const r = resolveModulePath(fromFileAbs, moduleSpec, repoRoot, null);
    resolved = r.resolved;
  }

  return {
    lazy: Boolean(moduleSpec),
    moduleSpecifier: moduleSpec,
    resolved,
    symbol,
    loaderKind: moduleSpec ? 'dynamic-import' : 'unknown',
    raw: raw.slice(0, 200),
  };
}

function walkRoutes(arrNode, prefix, fileRel, fromFileAbs, repoRoot, out, relations) {
  if (!arrNode || !ts.isArrayLiteralExpression(arrNode)) return;

  for (const el of arrNode.elements) {
    if (!ts.isObjectLiteralExpression(el)) continue;
    const pathNode = getProp(el, 'path');
    const pathStr = asString(pathNode) ?? '';
    const fullPath = [prefix, pathStr].filter((p) => p !== undefined && p !== null).join('/');
    const normalized = `/${fullPath}`.replace(/\/+/g, '/').replace(/\/$/, '') || '/';

    const redirectTo = asString(getProp(el, 'redirectTo'));
    const componentNode = getProp(el, 'component');
    const load = extractLoadComponent(getProp(el, 'loadComponent'), fromFileAbs, repoRoot);
    const canActivate = asIdentifierList(getProp(el, 'canActivate'));
    const canDeactivate = asIdentifierList(getProp(el, 'canDeactivate'));
    const canMatch = asIdentifierList(getProp(el, 'canMatch'));
    const title = asString(getProp(el, 'title'));

    const route = {
      path: normalized,
      pathSegment: pathStr,
      file: fileRel,
      redirectTo,
      component: componentNode ? componentNode.getText() : null,
      lazy: load.lazy || load.loaderKind === 'identifier',
      loadComponent:
        load.lazy || load.loaderKind === 'identifier'
          ? {
              moduleSpecifier: load.moduleSpecifier,
              resolved: load.resolved,
              symbol: load.symbol,
              loaderKind: load.loaderKind,
              note: load.note ?? null,
            }
          : null,
      canActivate,
      canDeactivate,
      canMatch,
      title,
      evidence: 'Routes array object literal',
      confidence: 'high',
    };
    out.push(route);

    if (load.resolved) {
      relations.push({
        type: 'routes_to',
        from: fileRel,
        to: load.resolved,
        path: normalized,
        evidence: `loadComponent import('${load.moduleSpecifier}')`,
        confidence: 'high',
      });
    }

    const children = getProp(el, 'children');
    if (children) {
      const childPrefix = fullPath;
      walkRoutes(children, childPrefix, fileRel, fromFileAbs, repoRoot, out, relations);
    }
  }
}

/**
 * @returns {{ routes: object[], relations: object[] }}
 */
export function analyzeRoutesFile(absPath, repoRoot) {
  if (!fs.existsSync(absPath)) {
    return { routes: [], relations: [], error: `missing ${absPath}` };
  }
  const text = fs.readFileSync(absPath, 'utf8');
  const fileRel = toPosix(path.relative(repoRoot, absPath));
  const sf = ts.createSourceFile(fileRel, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  Object.defineProperty(sf, 'fileName', { value: absPath });

  const routes = [];
  const relations = [];

  for (const stmt of sf.statements) {
    // export const routes: Routes = [ ... ]
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (!decl.initializer) continue;
        const name = decl.name?.getText?.() ?? '';
        if (name === 'routes' || name.endsWith('Routes') || name.endsWith('routes')) {
          walkRoutes(decl.initializer, '', fileRel, absPath, repoRoot, routes, relations);
        }
      }
    }
  }

  return { routes, relations };
}

/**
 * Localiza archivos de rutas típicos bajo src/.
 */
export function discoverRouteFiles(repoRoot) {
  const candidates = ['src/app/app.routes.ts', 'src/app/app.routes.server.ts'];
  return candidates.map((rel) => path.join(repoRoot, rel)).filter((abs) => fs.existsSync(abs));
}
