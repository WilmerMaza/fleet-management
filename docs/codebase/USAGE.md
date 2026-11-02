# Usage — Codebase Mapping

## Primer escaneo

```bash
npm run code-map:bootstrap
```

Genera `docs/codebase/*.md` y `docs/codebase/generated/*.json`.

## Actualizar

```bash
npm run code-map:update
```

Reanaliza solo archivos con hash distinto o nuevos/eliminados. Si cambia la huella de config (`package.json`, `tsconfig*`, `angular.json`) o el esquema, fuerza rebuild completo.

## Validar

```bash
npm run code-map:validate
```

## Informe

```bash
npm run code-map:report
```

## Limpiar caché

```bash
npm run code-map:clean-cache
```

Solo borra `docs/codebase/.cache/`. No elimina mapas publicados ni código de la app.

## Consultar un módulo (ejemplo real: customers)

1. Abre `MODULES.md` → sección clientes.
2. `generated/routes.json` → paths `/app/customers`.
3. `generated/symbols.json` → busca `CustomersPage`.
4. Lee `src/app/features/customers/customers.page.ts` para confirmar `inject(CUSTOMER_REPOSITORY)`.

## Analizar impacto

1. Localiza el archivo en `generated/files.json`.
2. Filtra `generated/graph.json` edges donde `from` o `to` coinciden.
3. Revisa consumidores `tests` y `routes_to`.

## Índice corrupto

```bash
npm run code-map:clean-cache
npm run code-map:bootstrap
npm run code-map:validate
```

## Skill y regla

- Skill: `.cursor/skills/codebase-mapping/SKILL.md`
- Regla: `.cursor/rules/codebase-context.mdc`
