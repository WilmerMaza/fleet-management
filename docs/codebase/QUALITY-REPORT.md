# Quality Report

## Validación

- OK: **true**
- Errores: _ninguno_
- Warnings: _ninguno_

## Tiempos (ms)

- Inventario: 203
- Program TS: 4762
- Análisis: 641
- Rutas: 15
- Docs/artefactos: 76
- Total: 5961

## Cobertura

- Archivos en inventario: 985
- Archivos con análisis TS (bajo program `src/`): 287
- Símbolos: 2228
- Componentes Angular detectados: 94
- Injectables: 32
- Rutas: 63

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
