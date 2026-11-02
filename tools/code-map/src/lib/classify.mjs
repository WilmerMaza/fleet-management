/**
 * Clasificación funcional de archivos del repositorio KONTI / Angular.
 */

import path from 'node:path';

/**
 * @param {string} relPosix
 * @returns {{ kind: string, layer: string, feature: string | null, classification: string }}
 */
export function classifyFile(relPosix) {
  const base = path.posix.basename(relPosix);
  const ext = path.posix.extname(base);
  let kind = 'other';
  let layer = 'repo';
  let feature = null;
  let classification = 'misc';

  if (relPosix.startsWith('src/app/core/')) layer = 'core';
  else if (relPosix.startsWith('src/app/data-access/')) layer = 'data-access';
  else if (relPosix.startsWith('src/app/features/')) layer = 'features';
  else if (relPosix.startsWith('src/app/shared/')) layer = 'shared';
  else if (relPosix.startsWith('src/styles') || relPosix === 'src/styles.scss') layer = 'styles';
  else if (relPosix.startsWith('src/environments/')) layer = 'environments';
  else if (relPosix.startsWith('src/')) layer = 'src';
  else if (relPosix.startsWith('docs/')) layer = 'docs';
  else if (relPosix.startsWith('design-system/')) layer = 'design-system';
  else if (relPosix.startsWith('tools/')) layer = 'tools';
  else if (relPosix.startsWith('.cursor/')) layer = 'agents';
  else if (relPosix.startsWith('public/')) layer = 'public';

  const m = relPosix.match(/^src\/app\/features\/([^/]+)/);
  if (m) feature = m[1];
  if (relPosix.startsWith('src/app/features/admin/')) {
    const m2 = relPosix.match(/^src\/app\/features\/admin\/([^/]+)/);
    feature = m2 ? `admin/${m2[1]}` : 'admin';
  }

  if (ext === '.ts') {
    if (base.endsWith('.spec.ts')) {
      kind = 'test';
      classification = 'unit-test';
    } else if (base.endsWith('.page.ts') || /\.page\.ts$/.test(base)) {
      kind = 'component';
      classification = 'page';
    } else if (base.includes('.guard.')) {
      kind = 'guard';
      classification = 'guard';
    } else if (base.includes('.interceptor.')) {
      kind = 'interceptor';
      classification = 'interceptor';
    } else if (base.includes('.pipe.')) {
      kind = 'pipe';
      classification = 'pipe';
    } else if (base.includes('.directive.')) {
      kind = 'directive';
      classification = 'directive';
    } else if (base.includes('.model.') || relPosix.includes('/models/')) {
      kind = 'model';
      classification = 'model';
    } else if (base.includes('.repository.') || relPosix.includes('/repositories/')) {
      kind = 'service';
      classification = 'repository';
    } else if (base.includes('.service.') || base.endsWith('.service.ts')) {
      kind = 'service';
      classification = 'service';
    } else if (base.includes('routes') || base === 'app.routes.ts') {
      kind = 'routes';
      classification = 'routes';
    } else if (base.includes('.constants.') || relPosix.includes('/constants/')) {
      kind = 'constants';
      classification = 'constants';
    } else if (relPosix.includes('/tokens/')) {
      kind = 'token';
      classification = 'di-token';
    } else if (relPosix.includes('/utils/') || relPosix.includes('/format/')) {
      kind = 'util';
      classification = 'util';
    } else if (base === 'main.ts' || base === 'app.config.ts' || base === 'app.ts') {
      kind = 'bootstrap';
      classification = 'entry';
    } else {
      kind = 'typescript';
      classification = 'typescript';
    }
  } else if (ext === '.html') {
    kind = 'template';
    classification = 'template';
  } else if (ext === '.scss' || ext === '.css') {
    kind = 'style';
    classification = 'style';
  } else if (ext === '.md') {
    kind = 'doc';
    classification = 'markdown';
  } else if (ext === '.json') {
    kind = 'config';
    classification = 'json';
  } else if (ext === '.svg' || ext === '.png' || ext === '.jpg' || ext === '.webp') {
    kind = 'asset';
    classification = 'asset';
  }

  return { kind, layer, feature, classification };
}

/**
 * Inferencia ligera de tipo Angular a partir del texto fuente (evidencia textual).
 * No sustituye el análisis AST; se usa como clasificación preliminar.
 */
export function detectAngularHints(source) {
  const hints = {
    isComponent: /@Component\s*\(/.test(source),
    isInjectable: /@Injectable\s*\(/.test(source),
    isDirective: /@Directive\s*\(/.test(source),
    isPipe: /@Pipe\s*\(/.test(source),
    isNgModule: /@NgModule\s*\(/.test(source),
    usesSignals: /\b(signal|computed|effect|linkedSignal|toSignal)\s*\(/.test(source),
    usesInject: /\binject\s*\(/.test(source),
    usesReactiveForms: /\bFormBuilder\b|\bFormGroup\b|\bFormControl\b/.test(source),
    usesRxjs: /\bfrom\s+['"]rxjs['"]/.test(source) || /\bObservable\b/.test(source),
    hasLoadComponent: /\bloadComponent\s*:/.test(source),
    hasHttpClient: /\bHttpClient\b/.test(source),
  };
  return hints;
}
