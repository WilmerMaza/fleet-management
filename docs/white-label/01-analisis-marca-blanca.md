# Marca blanca — análisis y plan

Estado: **fases 1 a 4 implementadas** (tema en ejecución, API, página de parametrización y logo/isotipo en Cloudflare R2). Fase 5 pendiente (opcional). Contrato: `docs/api-contracts/27-branding.md`.
Fecha: 2026-12-18.

## 1. Objetivo

Que cada `Business` (tenant) configure su **logotipo** y **colores** y que la app interna y el portal del cliente se vean con su marca, manteniendo el design system KONTI como base.

## 2. Decisiones de alcance (validadas)

| Tema            | Decisión                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------- |
| Alcance         | App interna (`/app/**`) + portal del cliente (`/portal`). Login y dominio propio: fase 5 opcional |
| Colores         | El negocio elige **primario + acento**; los demás tonos se derivan                                |
| Logo            | **Subida de archivo** (implementar almacenamiento; no URL a mano)                                 |
| Quién configura | **ADMIN del negocio** desde Configuración                                                         |
| Atribución      | «Con tecnología de KONTI» discreto (pie del sidebar / portal)                                     |

Fijos (no personalizables): neutros, tinta (`$color-ink`), sidebar oscuro (`$color-nav`), semánticos (éxito, alerta, error, info). Regla: marca ≠ semántica.

## 3. Situación encontrada

- Los colores eran **variables SCSS** (`src/styles/_colors.scss`), resueltas al compilar: imposible variar por tenant con un solo build. Uso: `$color-primary` 150 usos / 46 archivos; `$color-accent` 33 / 13; derivados y nav ≈ 40.
- `styles.scss` ya publicaba `--mat-sys-*`, `--fleet-*`, `--konti-*` desde Sass → Material ya consumía variables CSS.
- Solo 4 usos de `rgba()` Sass sobre tokens de marca (incompatibles con `var()`).
- Logo fijo: `admin-shell.html` (`/brand/konti-symbol-on-dark.svg` + «KONTI»), portal (texto «KONTI»), `index.html` (título, favicon, `theme-color`).
- Front `Business.logoUrl?` existe; **Prisma `Business` no tiene logo ni colores** (desalineado).
- Contrato `08-attachments` define URL firmada, pero **no hay módulo de almacenamiento** en el API. Fidelización guarda `logoUrl` como URL («MVP hasta attachments»).
- Antecedente: `LoyaltyProgramPassDesign` (colores `VarChar(9)` + `logoUrl` por negocio).
- `SETTINGS_SPEC.md` ya contemplaba «logo y branding» como `BLOCKED` por falta de contrato, repositorio y storage.

## 4. Arquitectura

### 4.1 Tema en ejecución (fase 1 — hecho)

```text
_colors.scss   $color-primary: var(--brand-primary)  … (tokens de marca = var())
styles.scss    :root { --brand-*: <valores KONTI> }  (desde $brand-theme-defaults)
BrandThemeService.apply({ primaryColor, accentColor })
               → deriveBrandPalette() → style.setProperty('--brand-*') en <html>
```

Variables: `primary`, `primary-pressed`, `primary-bright`, `primary-soft`, `primary-overlay`, `accent`, `accent-pressed`, `accent-soft`, `nav-hover`.

- Sin marca propia (o igual a KONTI) se quitan las variables inline → valores KONTI, píxel idéntico al estado previo.
- Derivación (`core/branding/brand-palette.ts`): pressed = L−6 % (HSL), bright = L+8 %, soft = 14 % del color sobre blanco, overlays = alpha.
- Sin caché en `localStorage`: `restoreSession` corre en el initializer antes del primer render y trae `business.branding`, así que no hay destello; una caché mostraría la marca del último negocio en el login.
- Regla nueva para SCSS: los tokens de marca **no** admiten funciones de color Sass; usar `color-mix(in srgb, $color-accent 28%, transparent)`.

### 4.2 Accesibilidad (obligatoria, front y back)

- Primario vs texto blanco ≥ 4,5:1 (botones `mat-flat-button`, `.btn`).
- Acento vs tinta `#0F172A` ≥ 4,5:1 (`$color-text-on-accent`).
- Helper: `brandContrastIssues()`. El backend repite la validación (no confiar en el cliente).
- Aviso (no bloqueo) si el primario se parece a un semántico (rojo/verde) — pendiente de criterio.

### 4.3 Backend (fase 2 — hecho) — módulo greenfield `branding`

Implementado en `back-fleet-management/src/modules/branding` (puerto + repositorio Prisma, auditoría `BUSINESS_BRANDING_UPDATED` / `BUSINESS_BRANDING_RESET` en la misma TX, permiso `settings.branding` sembrado por migración `20261218010000_business_branding`). Tabla real `business_brandings` con `logo_url` / `symbol_url` (varchar 500) en lugar de `*_file_id`; se migrará cuando exista la fase 4. `show_powered_by` no se creó (siempre visible).

Diseño original:

| Campo                      | Tipo              | Nota                                              |
| -------------------------- | ----------------- | ------------------------------------------------- |
| `business_id`              | uuid PK/FK        | tenant                                            |
| `display_name`             | varchar(60)?      | nombre comercial visible; vacío → `Business.name` |
| `primary_color`            | varchar(7)        | `#RRGGBB`, AA vs blanco                           |
| `accent_color`             | varchar(7)        | `#RRGGBB`, AA vs tinta                            |
| `logo_file_id`             | uuid?             | logo horizontal (portal, encabezados)             |
| `symbol_file_id`           | uuid?             | isotipo cuadrado (sidebar colapsado, favicon)     |
| `show_powered_by`          | bool default true | reservado; hoy siempre true                       |
| `updated_at`, `updated_by` |                   |                                                   |

Contrato propuesto (a formalizar como `docs/api-contracts/27-branding.md` en ambos repos):

- `GET /api/v1/businesses/{businessId}/branding` → `{ displayName, primaryColor, accentColor, logoUrl, symbolUrl, updatedAt }` (KONTI por defecto si no hay fila).
- `PUT /api/v1/businesses/{businessId}/branding` → upsert; 422 `BRANDING_LOW_CONTRAST` / `INVALID_COLOR`.
- `POST …/branding/logo/upload-url` + confirmación (o reutilizar el flujo de `08-attachments` con `entityType = BUSINESS_BRANDING`).
- `DELETE …/branding` → restaurar KONTI.
- Sesión (`/auth/me`, login, `switch-business`): incluir `business.branding` para evitar una petición extra.
- Portal: la sesión del portal incluye el branding del negocio del vehículo.
- Permiso nuevo `SettingsBranding` (ADMIN). Auditoría `BUSINESS_BRANDING_UPDATED` en la misma TX.
- Logo: PNG/SVG/WebP ≤ 512 KB; SVG sanitizado (sin scripts) o rasterizado.

### 4.4 Almacenamiento de archivos (fase 4 — hecho, Cloudflare R2)

Implementado: `FileStoragePort` + `R2FileStorageAdapter` en `back-fleet-management/src/shared/storage`. Subida a través del API (multipart, ≤ 512 KB, dentro del límite de 4,5 MB de Vercel) en lugar de URL firmada: el API valida el contenido con sharp y guarda siempre un PNG reprocesado (SVG rasterizado, sin scripts), y el bucket no necesita CORS. Lectura pública por `R2_PUBLIC_BASE_URL`. Para evidencias grandes se añadirá subida firmada al mismo puerto.

Diseño original:

Puerto `FileStoragePort` en `shared` con adaptador S3/R2 (URL firmada de subida + URL pública/firmada de lectura). Sirve también para evidencias y documentos. Decidir proveedor (S3, R2, GCS).

### 4.5 Frontend (fase 3 — hecho)

Sin mock (el front ya consume solo HTTP). Componentes reales: `shared/forms/fleet-color-field.ts`, `features/settings/branding/components/brand-preview/`. Título vía `BrandAwareTitle` (reemplaza «KONTI» por el nombre visible). La sección de logo muestra un aviso hasta la fase 4.

Diseño original:

```text
data-access/models/business-branding.model.ts
data-access/repositories/branding.repository.ts   (+ token BRANDING_REPOSITORY)
data-access/mocks/branding-mock.repository.ts
data-access/http/branding-http.repository.ts
shared/forms/fleet-color-field/                    matInput hex + muestra (sin <input type=color> suelto)
features/settings/branding/
  constants/branding-form.constants.ts
  utils/branding-form-payload.ts                   normalizeHexColor + build/has*
  components/branding-form/                        logo, isotipo, colores, contraste, vista previa
  branding-form.page.ts                            dialogs.result + unsavedChangesGuard
```

- Ruta `/app/settings/branding`, `data.permissions` + entrada en `NAVIGATION_CONFIG` (sección Administración).
- Consumidores del logo: `admin-shell` (símbolo + nombre), portal (login y home), favicon, `document.title` (`KontiTitleStrategy`), `<meta theme-color>`.
- `AuthService`: al iniciar/cambiar negocio → `BrandThemeService.apply(branding)`; al cerrar sesión → `reset()`.
- Vista previa en vivo: aplicar la paleta a un contenedor local (variables en el elemento) sin tocar `<html>` hasta guardar.
- Opcional: el diseño de pase de fidelización toma los colores de marca como valores iniciales.

## 5. Fases

| Fase | Contenido                                                                     | Estado                                     |
| ---- | ----------------------------------------------------------------------------- | ------------------------------------------ |
| 1    | Tokens de marca en variables CSS + `BrandThemeService` + derivación + tests   | **Hecho**                                  |
| 2    | API: tabla, endpoints, permiso, auditoría, branding en sesión                 | **Hecho** (migración pendiente de aplicar) |
| 3    | Página de parametrización (HTTP) + logo en shell, portal, favicon, título     | **Hecho**                                  |
| 4    | Almacenamiento de archivos (puerto + adaptador R2) y subida de logo e isotipo | **Hecho** (requiere variables `R2_*`)      |
| 5    | (Opcional) Marca antes del login / subdominio o dominio propio                | Pendiente                                  |

## 6. Riesgos y pendientes

- Contraste insuficiente o primario confundible con semánticos.
- CSS por componente crece ~2–4 % (`var(--brand-…)` es más largo que un hex); presupuestos de estilos ya excedidos antes del cambio.
- PDFs, correos y Google/Apple Wallet necesitan el logo por su propio canal.
- Marca antes del login exige resolver el tenant por host o slug (hoy solo se conoce tras autenticarse).
- Objetos huérfanos en R2 si falla el borrado (best-effort, queda en logs).
