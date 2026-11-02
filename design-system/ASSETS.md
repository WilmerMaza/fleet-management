# Brand assets — KONTI

Fuente: `design-system/assets/KONTI Brand Identity Styleguide.png` + `design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`.

## Dos carpetas (no mezclar)

| Carpeta                 | URL en app   | Rol                                                                                                 |
| ----------------------- | ------------ | --------------------------------------------------------------------------------------------------- |
| `design-system/assets/` | _(ninguna)_  | Referencias de marca para docs/agentes (manual, styleguide, campañas). **No** se sirven en runtime. |
| `public/brand/`         | `/brand/...` | Assets de producto que usa Angular (login, shell, favicon). **Sí** se sirven estáticos.             |

Ejemplo: el login carga `/brand/login-hero.jpg` → archivo `public/brand/login-hero.jpg`.  
No apuntar la UI a `design-system/assets/…`.

## Referencias de marca (docs)

Archivos en `design-system/assets/`:

| Archivo                                     | Uso                                 |
| ------------------------------------------- | ----------------------------------- |
| `KONTI_manual_marca_visual.png`             | Dirección visual general del manual |
| `KONTI Brand Identity Styleguide.png`       | Styleguide (logo, color, tipo)      |
| `KONTI_ Vehículos Siempre Contigo.png`      | Pieza de campaña / mensaje          |
| `Amanecer alpino junto al lago.png`         | Referencia fotográfica              |
| `konti-symbol.png` / `konti-symbol-512.png` | Símbolo de marca (fuente)           |
| `konti-logo-horizontal.png`                 | Lockup horizontal (fuente)          |
| `konti-app-icon-512.png`                    | App icon (fuente)                   |

## Uso en producto (`public/brand/` → `/brand/…`)

| Contexto                                                  | Ruta en código                                                                                          | Archivo                                                                                                                                                                                                                                            |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login (hero foto)                                         | `/brand/login-hero.jpg`                                                                                 | `public/brand/login-hero.jpg`                                                                                                                                                                                                                      |
| Login (shapes)                                            | `/brand/login-shapes.svg`                                                                               | `public/brand/login-shapes.svg`                                                                                                                                                                                                                    |
| Login (lockup hero)                                       | `/brand/konti-symbol-on-dark.png`                                                                       | `public/brand/konti-symbol-on-dark.png`                                                                                                                                                                                                            |
| Login (lockup card)                                       | `/brand/konti-symbol.png`                                                                               | `public/brand/konti-symbol.png`                                                                                                                                                                                                                    |
| Login (iconos features)                                   | `svgIcon="login:car\|document\|fleet\|bell"`                                                            | `public/icons/login/*.svg` (registrados en `src/app/features/auth/icons/login-icons.ts`)                                                                                                                                                           |
| Login (logos sociales)                                    | `/icons/social/google.svg`, `/icons/social/microsoft.svg`                                               | `public/icons/social/*.svg`                                                                                                                                                                                                                        |
| Sidebar / dark UI (marca)                                 | `/brand/konti-symbol-on-dark.svg` (40 px; margen transparente de 7 px compensado en `admin-shell.scss`) | `public/brand/konti-symbol-on-dark.svg`                                                                                                                                                                                                            |
| Iconos de producto (navegación, estados vacíos, acciones) | `<mat-icon fontSet="material-symbols-outlined">nombre</mat-icon>`                                       | Fuente _Material Symbols Outlined_ vía `<link>` de Google Fonts en `src/index.html` (`DECISIONS.md` n.º 4 = A). Convive con _Material Icons_ (relleno) mientras existan usos heredados. Sin conexión a Google Fonts se ve el nombre de la ligadura |
| Favicon / app icon                                        | `/favicon.svg`, `/favicon.ico`, `/brand/konti-app-icon-*.png`                                           | `public/` + `public/brand/`                                                                                                                                                                                                                        |
| Lockups SVG                                               | `/brand/konti-logo-horizontal.svg`, `/brand/konti-logo-vertical.svg`                                    | `public/brand/*.svg`                                                                                                                                                                                                                               |

**Importante:** en templates/SCSS usar rutas absolutas `/brand/...`. Relativas fallan bajo `/app/*`.

## Variantes

- **Color** (fondos claros): símbolo navy + teal + spot verde.
- **Sobre oscuro**: piezas navy → blanco; teal → `#19C3B1`; spot verde.
- **App icon**: squircle `#0F172A` + símbolo on-dark.
- **Monocromo**: usar SVG y forzar `currentColor` si se necesita (impresión).

## Tamaños mínimos (styleguide)

- Logo horizontal: ≥ 24px de alto
- Símbolo solo: ≥ 16px
- Área de respeto: ~1× el diámetro del punto verde alrededor del lockup

## Paleta seed (styleguide)

| Rol               | Hex       |
| ----------------- | --------- |
| Primary / Ink     | `#0F172A` |
| Secondary / CTA   | `#0F5B5B` |
| Accent            | `#19C3B1` |
| Brand spot (logo) | `#52B021` |
| Soft              | `#D1FAE5` |
| Canvas            | `#F7F9FA` |
| Warning           | `#F4A340` |
| Success           | `#16A34A` |
| Error             | `#DC3E42` |
| Surface dark      | `#1E293B` |

SCSS: `src/styles/_colors.scss`
