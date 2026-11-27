# Quality Report

## Validación

- OK: **true**
- Errores: _ninguno_
- Warnings: _ninguno_

## Tiempos (ms)

- Inventario: 169
- Program TS: 2333
- Análisis: 133
- Rutas: 11
- Docs/artefactos: 55
- Total: 2789

## Cobertura

- Archivos en inventario: 1209
- Archivos con análisis TS (bajo program `src/`): 259
- Símbolos: 2058
- Componentes Angular detectados: 86
- Injectables: 39
- Rutas: 60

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
