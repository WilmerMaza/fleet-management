/**
 * Loader lazy del placeholder de módulo no implementado.
 */
export function loadModulePlaceholder() {
  return import('../../shared/components/module-placeholder/module-placeholder').then(
    (m) => m.ModulePlaceholderComponent,
  );
}
