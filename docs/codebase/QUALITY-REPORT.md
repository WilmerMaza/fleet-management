# Quality Report

## Validación

- OK: **true**
- Errores: _ninguno_
- Warnings: _ninguno_

## Tiempos (ms)

- Inventario: 228
- Program TS: 2790
- Análisis: 243
- Rutas: 10
- Docs/artefactos: 131
- Total: 3474

## Cobertura

- Archivos en inventario: 1219
- Archivos con análisis TS (bajo program `src/`): 347
- Símbolos: 3002
- Componentes Angular detectados: 120
- Injectables: 43
- Rutas: 73

## Limitaciones

- El índice es análisis estático: un import no prueba uso en runtime.
- inject(Token) registra el token textual; la resolución al provider concreto puede requerir lectura de provideDataAccess.
- No se ejecuta el compilador Angular completo (plantillas HTML no se type-checkean aquí).
- consumes_endpoint solo captura literales en llamadas get/post/…; los mocks no generan endpoints.
- NgModules: ninguno detectado (Angular 22 standalone).
- loadComponent por identificador (p. ej. loadModulePlaceholder) se marca lazy con destino no resuelto a archivo.
- Interceptores HTTP: carpeta core/interceptors puede estar vacía; no inventar interceptores ausentes.

## Cómo regenerar

```bash
npm run code-map:bootstrap   # escaneo completo
npm run code-map:update      # incremental
npm run code-map:validate
npm run code-map:report
```
