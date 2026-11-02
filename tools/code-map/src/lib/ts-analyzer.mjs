/**
 * Análisis estático TypeScript mediante Compiler API.
 *
 * Extrae símbolos, imports/exports, inyección `inject()`, decoradores Angular
 * y relaciones de plantilla/estilo. Distingue resolución comprobada vs fallida.
 */

import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { toPosix, hashText } from './config.mjs';
import { detectAngularHints } from './classify.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

/**
 * @param {string} repoRoot
 * @param {string} tsconfigPath
 */
export function createTsProgram(repoRoot, tsconfigPath) {
  if (!fs.existsSync(tsconfigPath)) {
    return { program: null, checker: null, configFile: null, error: `missing ${tsconfigPath}` };
  }

  const configFile = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  if (configFile.error) {
    return {
      program: null,
      checker: null,
      configFile: null,
      error: ts.flattenDiagnosticMessageText(configFile.error.messageText, '\n'),
    };
  }

  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    path.dirname(tsconfigPath),
  );

  const program = ts.createProgram({
    rootNames: parsed.fileNames,
    options: {
      ...parsed.options,
      noEmit: true,
      skipLibCheck: true,
    },
  });

  return { program, checker: program.getTypeChecker(), configFile: tsconfigPath, error: null };
}

function lineOf(sf, pos) {
  const lc = sf.getLineAndCharacterOfPosition(pos);
  return { line: lc.line + 1, character: lc.character + 1 };
}

function symbolId(fileRel, name, kind, line) {
  return `${fileRel}#${kind}:${name}@${line}`;
}

/**
 * Resuelve un módulo de import relativo o bare. Bare modules → unresolved_external.
 */
export function resolveModulePath(fromFileAbs, moduleSpecifier, repoRoot, compilerOptions) {
  if (moduleSpecifier.startsWith('.')) {
    const base = path.resolve(path.dirname(fromFileAbs), moduleSpecifier);
    const candidates = [
      base,
      `${base}.ts`,
      `${base}.tsx`,
      path.join(base, 'index.ts'),
      `${base}.d.ts`,
    ];
    for (const c of candidates) {
      if (fs.existsSync(c) && fs.statSync(c).isFile()) {
        return { resolved: toPosix(path.relative(repoRoot, c)), status: 'resolved' };
      }
    }
    return { resolved: null, status: 'unresolved' };
  }

  // Path mapping via TS si hay program host
  if (compilerOptions?.paths) {
    // Sin paths en KONTI hoy; se deja para futuro
  }

  if (
    moduleSpecifier.startsWith('@angular/') ||
    moduleSpecifier.startsWith('rxjs') ||
    !moduleSpecifier.startsWith('.')
  ) {
    return { resolved: null, status: 'external', external: moduleSpecifier };
  }

  return { resolved: null, status: 'unresolved' };
}

function getDecoratorName(decorator) {
  const expr = decorator.expression;
  if (ts.isCallExpression(expr) && ts.isIdentifier(expr.expression)) return expr.expression.text;
  if (ts.isIdentifier(expr)) return expr.text;
  return null;
}

function readObjectPropString(obj, propName) {
  if (!obj || !ts.isObjectLiteralExpression(obj)) return null;
  for (const prop of obj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const name = prop.name?.getText?.() ?? '';
    if (name !== propName) continue;
    if (
      ts.isStringLiteral(prop.initializer) ||
      ts.isNoSubstitutionTemplateLiteral(prop.initializer)
    ) {
      return prop.initializer.text;
    }
  }
  return null;
}

function readObjectPropArrayStrings(obj, propName) {
  if (!obj || !ts.isObjectLiteralExpression(obj)) return [];
  for (const prop of obj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const name = prop.name?.getText?.() ?? '';
    if (name !== propName) continue;
    if (ts.isArrayLiteralExpression(prop.initializer)) {
      return prop.initializer.elements
        .filter((e) => ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e))
        .map((e) => e.text);
    }
  }
  return [];
}

/**
 * Analiza un SourceFile del program.
 */
export function analyzeSourceFile(sf, repoRoot, checker) {
  const fileRel = toPosix(path.relative(repoRoot, sf.fileName));
  if (fileRel.startsWith('..')) {
    return null;
  }

  const sourceText = sf.getFullText();
  const hints = detectAngularHints(sourceText);
  const symbols = [];
  const imports = [];
  const relations = [];
  const injects = [];
  const angular = {
    components: [],
    injectables: [],
    directives: [],
    pipes: [],
    ngModules: [],
  };

  // Imports
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const moduleSpecifier = stmt.moduleSpecifier.text;
    const resolved = resolveModulePath(sf.fileName, moduleSpecifier, repoRoot, null);
    const imported = [];
    const clause = stmt.importClause;
    if (clause?.name) imported.push({ name: clause.name.text, kind: 'default' });
    if (clause?.namedBindings) {
      if (ts.isNamespaceImport(clause.namedBindings)) {
        imported.push({ name: clause.namedBindings.name.text, kind: 'namespace' });
      } else if (ts.isNamedImports(clause.namedBindings)) {
        for (const el of clause.namedBindings.elements) {
          imported.push({
            name: el.name.text,
            kind: 'named',
            original: el.propertyName?.text ?? el.name.text,
          });
        }
      }
    }

    imports.push({
      from: fileRel,
      moduleSpecifier,
      resolved: resolved.resolved,
      status: resolved.status,
      external: resolved.external ?? null,
      imported,
      typeOnly: Boolean(stmt.importClause?.isTypeOnly),
      evidence: 'import_declaration',
      confidence:
        resolved.status === 'resolved'
          ? 'high'
          : resolved.status === 'external'
            ? 'high'
            : 'medium',
    });

    if (resolved.resolved) {
      relations.push({
        type: 'imports',
        from: fileRel,
        to: resolved.resolved,
        evidence: `import '${moduleSpecifier}'`,
        confidence: 'high',
      });
    }
  }

  // Exports / reexports
  for (const stmt of sf.statements) {
    if (ts.isExportDeclaration(stmt)) {
      const moduleSpecifier =
        stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier)
          ? stmt.moduleSpecifier.text
          : null;
      if (moduleSpecifier) {
        const resolved = resolveModulePath(sf.fileName, moduleSpecifier, repoRoot, null);
        relations.push({
          type: 'reexports',
          from: fileRel,
          to: resolved.resolved,
          moduleSpecifier,
          status: resolved.status,
          evidence: `export … from '${moduleSpecifier}'`,
          confidence: resolved.status === 'resolved' ? 'high' : 'medium',
        });
      }
    }
  }

  function visit(node) {
    // Classes / functions / enums / interfaces / type aliases
    if (ts.isClassDeclaration(node) && node.name) {
      const start = lineOf(sf, node.getStart(sf));
      const end = lineOf(sf, node.end);
      const name = node.name.text;
      const isExported = Boolean(
        node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
      );
      const decorators = ts.canHaveDecorators(node)
        ? (ts.getDecorators(node) ?? []).map(getDecoratorName).filter(Boolean)
        : [];

      const id = symbolId(fileRel, name, 'class', start.line);
      symbols.push({
        id,
        name,
        kind: 'class',
        file: fileRel,
        lineStart: start.line,
        lineEnd: end.line,
        exported: isExported,
        decorators,
      });

      for (const dec of ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []) : []) {
        const dName = getDecoratorName(dec);
        if (!dName || !ts.isCallExpression(dec.expression)) continue;
        const arg0 = dec.expression.arguments[0];
        if (dName === 'Component') {
          const selector = readObjectPropString(arg0, 'selector');
          const templateUrl = readObjectPropString(arg0, 'templateUrl');
          const styleUrls = [
            ...readObjectPropArrayStrings(arg0, 'styleUrl'),
            ...readObjectPropArrayStrings(arg0, 'styleUrls'),
          ];
          // styleUrl singular as string
          const styleUrl = readObjectPropString(arg0, 'styleUrl');
          if (styleUrl) styleUrls.push(styleUrl);
          const standaloneProp = (() => {
            if (!arg0 || !ts.isObjectLiteralExpression(arg0)) return null;
            for (const prop of arg0.properties) {
              if (!ts.isPropertyAssignment(prop)) continue;
              if ((prop.name?.getText?.() ?? '') !== 'standalone') continue;
              if (prop.initializer.kind === ts.SyntaxKind.TrueKeyword) return true;
              if (prop.initializer.kind === ts.SyntaxKind.FalseKeyword) return false;
            }
            return null; // Angular 19+ default standalone
          })();

          angular.components.push({
            symbolId: id,
            name,
            selector,
            standalone: standaloneProp === null ? 'default-standalone' : standaloneProp,
            templateUrl,
            styleUrls,
          });
          relations.push({
            type: 'declares',
            from: fileRel,
            to: id,
            evidence: '@Component',
            confidence: 'high',
          });
          if (templateUrl) {
            const resolved = resolveModulePath(sf.fileName, templateUrl, repoRoot, null);
            if (resolved.resolved) {
              relations.push({
                type: 'uses_template',
                from: fileRel,
                to: resolved.resolved,
                evidence: `templateUrl: '${templateUrl}'`,
                confidence: 'high',
              });
            }
          }
          for (const su of styleUrls) {
            const resolved = resolveModulePath(sf.fileName, su, repoRoot, null);
            if (resolved.resolved) {
              relations.push({
                type: 'uses_style',
                from: fileRel,
                to: resolved.resolved,
                evidence: `styleUrl(s): '${su}'`,
                confidence: 'high',
              });
            }
          }
        }
        if (dName === 'Injectable') {
          angular.injectables.push({ symbolId: id, name });
          relations.push({
            type: 'declares',
            from: fileRel,
            to: id,
            evidence: '@Injectable',
            confidence: 'high',
          });
        }
        if (dName === 'Directive') {
          angular.directives.push({
            symbolId: id,
            name,
            selector: readObjectPropString(arg0, 'selector'),
          });
        }
        if (dName === 'Pipe') {
          angular.pipes.push({
            symbolId: id,
            name,
            pipeName: readObjectPropString(arg0, 'name'),
          });
        }
        if (dName === 'NgModule') {
          angular.ngModules.push({ symbolId: id, name });
        }
      }
    }

    if ((ts.isFunctionDeclaration(node) || ts.isVariableStatement(node)) && node) {
      // Named function exports (guards as const/fn)
      if (ts.isFunctionDeclaration(node) && node.name) {
        const start = lineOf(sf, node.getStart(sf));
        const end = lineOf(sf, node.end);
        const isExported = Boolean(
          node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
        );
        symbols.push({
          id: symbolId(fileRel, node.name.text, 'function', start.line),
          name: node.name.text,
          kind: 'function',
          file: fileRel,
          lineStart: start.line,
          lineEnd: end.line,
          exported: isExported,
          decorators: [],
        });
      }
      if (ts.isVariableStatement(node)) {
        const isExported = Boolean(
          node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
        );
        for (const decl of node.declarationList.declarations) {
          if (!ts.isIdentifier(decl.name)) continue;
          const start = lineOf(sf, decl.getStart(sf));
          const end = lineOf(sf, decl.end);
          symbols.push({
            id: symbolId(fileRel, decl.name.text, 'variable', start.line),
            name: decl.name.text,
            kind: 'variable',
            file: fileRel,
            lineStart: start.line,
            lineEnd: end.line,
            exported: isExported,
            decorators: [],
          });
        }
      }
    }

    if (ts.isInterfaceDeclaration(node) && node.name) {
      const start = lineOf(sf, node.getStart(sf));
      const end = lineOf(sf, node.end);
      const isExported = Boolean(
        node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
      );
      symbols.push({
        id: symbolId(fileRel, node.name.text, 'interface', start.line),
        name: node.name.text,
        kind: 'interface',
        file: fileRel,
        lineStart: start.line,
        lineEnd: end.line,
        exported: isExported,
        decorators: [],
      });
    }

    if (ts.isTypeAliasDeclaration(node) && node.name) {
      const start = lineOf(sf, node.getStart(sf));
      const end = lineOf(sf, node.end);
      const isExported = Boolean(
        node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
      );
      symbols.push({
        id: symbolId(fileRel, node.name.text, 'type', start.line),
        name: node.name.text,
        kind: 'type',
        file: fileRel,
        lineStart: start.line,
        lineEnd: end.line,
        exported: isExported,
        decorators: [],
      });
    }

    if (ts.isEnumDeclaration(node) && node.name) {
      const start = lineOf(sf, node.getStart(sf));
      const end = lineOf(sf, node.end);
      const isExported = Boolean(
        node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
      );
      symbols.push({
        id: symbolId(fileRel, node.name.text, 'enum', start.line),
        name: node.name.text,
        kind: 'enum',
        file: fileRel,
        lineStart: start.line,
        lineEnd: end.line,
        exported: isExported,
        decorators: [],
      });
    }

    // inject(Token)
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'inject' &&
      node.arguments.length >= 1
    ) {
      const arg = node.arguments[0];
      const tokenText = arg.getText(sf);
      injects.push({
        file: fileRel,
        token: tokenText,
        line: lineOf(sf, node.getStart(sf)).line,
      });
      relations.push({
        type: 'injects',
        from: fileRel,
        to: tokenText,
        evidence: `inject(${tokenText})`,
        confidence: 'high',
        note: 'Token textual; no implica uso en runtime hasta que el componente se instancia.',
      });
    }

    // provide: X, useClass: Y
    if (
      ts.isPropertyAssignment(node) &&
      (node.name?.getText?.() ?? '') === 'provide' &&
      node.parent &&
      ts.isObjectLiteralExpression(node.parent)
    ) {
      const obj = node.parent;
      let useClass = null;
      for (const p of obj.properties) {
        if (!ts.isPropertyAssignment(p)) continue;
        if ((p.name?.getText?.() ?? '') === 'useClass') useClass = p.initializer.getText(sf);
      }
      if (useClass) {
        relations.push({
          type: 'provides',
          from: fileRel,
          to: useClass,
          token: node.initializer.getText(sf),
          evidence: `provide: ${node.initializer.getText(sf)}, useClass: ${useClass}`,
          confidence: 'high',
        });
      }
    }

    // HTTP-ish string endpoints (conservative)
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ['get', 'post', 'put', 'patch', 'delete', 'request'].includes(node.expression.name.text)
    ) {
      const first = node.arguments[0];
      if (first && (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first))) {
        const url = first.text;
        if (url.startsWith('/') || url.startsWith('http')) {
          relations.push({
            type: 'consumes_endpoint',
            from: fileRel,
            to: url,
            evidence: `${node.expression.name.text}('${url}')`,
            confidence: 'medium',
            note: 'Inferido por llamada get/post/… con literal; verificar receptor (HttpClient u otro).',
          });
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);

  // tests relation heuristic: foo.spec.ts → foo.ts
  if (fileRel.endsWith('.spec.ts')) {
    const target = fileRel.replace(/\.spec\.ts$/, '.ts');
    const absTarget = path.join(repoRoot, target);
    if (fs.existsSync(absTarget)) {
      relations.push({
        type: 'tests',
        from: fileRel,
        to: target,
        evidence: 'co-located .spec.ts naming',
        confidence: 'high',
      });
    }
  }

  return {
    file: fileRel,
    contentHash: hashText(sourceText),
    hints,
    symbols,
    imports,
    relations,
    injects,
    angular,
    analyzed: true,
  };
}

/**
 * Analiza todos los SourceFiles del program bajo src/.
 */
export function analyzeProgram(program, repoRoot) {
  const byFile = new Map();
  for (const sf of program.getSourceFiles()) {
    if (sf.isDeclarationFile) continue;
    const rel = toPosix(path.relative(repoRoot, sf.fileName));
    if (rel.startsWith('..') || !rel.startsWith('src/')) continue;
    const result = analyzeSourceFile(sf, repoRoot, program.getTypeChecker());
    if (result) byFile.set(rel, result);
  }
  return byFile;
}

/**
 * Análisis AST de un archivo suelto (fixtures / incremental sin program completo).
 */
export function analyzeFileText(fileRel, sourceText, repoRoot) {
  const sf = ts.createSourceFile(
    fileRel,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  // Fake absolute path for resolution
  const abs = path.join(repoRoot, fileRel);
  Object.defineProperty(sf, 'fileName', { value: abs });
  return analyzeSourceFile(sf, repoRoot, null);
}

export { ts };
