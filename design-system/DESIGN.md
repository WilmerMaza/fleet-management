# DESIGN.md — KONTI (tokens y atmósfera)

Documento corto de identidad visual. Reglas completas: `MASTER.md`.  
Manual de marca: `KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`.  
Styleguide visual: `assets/KONTI Brand Identity Styleguide.png`.  
Assets: `ASSETS.md` · `design-system/assets/` (docs) · `public/brand/` (runtime).

## Atmósfera

Enterprise SaaS moderno aplicado al ecosistema automotor: profesional, confiable, claro, preciso.  
Escritorio/tablet primarios; móvil para consulta y registro rápido.

Evitar: exceso de verde, gradientes decorativos, sombras pesadas, estética racing/tuning, Material stock como marca.

## Paleta (styleguide)

| Token         | Hex       | Rol                                   |
| ------------- | --------- | ------------------------------------- |
| Ink / Primary | `#0F172A` | Confianza, solidez — texto, sidebar   |
| Secondary     | `#0F5B5B` | Movilidad, tecnología — CTA principal |
| Accent        | `#19C3B1` | Acción, progreso                      |
| Brand spot    | `#52B021` | Punto del isologo                     |
| Soft          | `#D1FAE5` | Fondos / resaltes                     |
| Canvas        | `#F7F9FA` | Fondo interfaz                        |
| Surface       | `#FFFFFF` | Paneles, tablas                       |
| Surface dark  | `#1E293B` | Superficies oscuras                   |
| Muted         | `#64748B` | Texto secundario                      |
| Border        | `#E2E8F0` | Separadores                           |
| Success       | `#16A34A` | Cumple / OK / al día                  |
| Warning       | `#F4A340` | Por vencer / alertas                  |
| Danger        | `#DC3E42` | Vencido / error                       |

SCSS: `src/styles/_colors.scss` (`$color-*`).

**Regla:** verde de marca / accent ≠ verde de éxito ≠ spot del logo.

## Logos

- Horizontal + tagline → login / marketing
- Símbolo on-dark → sidebar, favicon, app icon
- Ver `ASSETS.md`, `design-system/assets/` y `public/brand/`

## Tipografía

- **Manrope** — logotipo, titulares de marca, login/hero
- **Inter** — dashboard, tablas, formularios, navegación
- `tabular-nums` para km, importes, fechas compactas

## Densidad y motion

- Densidad Material `-1` en tema global.
- Motion según KMDS (`motion/MOTION-DESIGN-SYSTEM.md`): micro 100–150 ms, componentes 150–280 ms, superficies y navegación 200–380 ms, énfasis 500–650 ms solo en momentos únicos. Sin scroll-theater en `/app/**`; parallax y scroll-reveal solo en superficies de marca.
- Radios: `4 / 8 / 12 / 16 / 20` px (`$radius-sm` … `$radius-2xl`).

## Material

Material aporta comportamiento y a11y. Overrides via `--mat-sys-*` y estilos KONTI. Prohibido: look Material stock (índigo/rosa default) como marca.
