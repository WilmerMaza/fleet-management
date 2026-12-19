# Quality Report

## Validación

- OK: **true**
- Errores: _ninguno_
- Warnings: _ninguno_

## Tiempos (ms)

- Inventario: 146
- Program TS: 2184
- Análisis: 216
- Rutas: 16
- Docs/artefactos: 60
- Total: 2664

## Cobertura

- Archivos en inventario: 1096
- Archivos con análisis TS (bajo program `src/`): 346
- Símbolos: 2733
- Componentes Angular detectados: 118
- Injectables: 41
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
