# Conventions

Derivadas del código y de `.cursor/rules/` (no inventadas).

1. **Idioma UI y JSDoc**: español.
2. **Páginas**: `*.page.ts` + html/scss colocalizados; lazy desde `app.routes.ts`.
3. **Permisos**: `FleetPermission.*` en `data.permissions` de la ruta.
4. **Listados**: patrón filters + skeleton primera carga + `fleet-table` (ver `customers.page.ts`).
5. **Escritura**: formularios en páginas `…/new` y `…/:id/edit` con `unsavedChangesGuard` cuando aplica.
6. **Tokens DI**: `CUSTOMER_REPOSITORY` etc. en `repositories.tokens.ts`.
7. **Colores**: solo tokens `src/styles/_colors.scss` (`$color-*`).
8. **Shared antes que HTML ad-hoc**.
9. **Tests**: Vitest + `*.spec.ts` colocalizados.
10. **Documentación de diseño**: `design-system/screens/<feature>/*_SPEC.md`.

## Canónicos

| Caso | Archivo |
|------|---------|
| Login (referencia UI) | `src/app/features/auth/pages/login/` |
| CRUD listado | `src/app/features/customers/customers.page.ts` |
| Shell | `src/app/core/layout/admin-shell.ts` |
| Providers data | `src/app/data-access/mocks/provide-data-access.ts` |
| Rutas | `src/app/app.routes.ts` |
