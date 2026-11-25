# Diagramas UML — Sistema ERP Ferretería LUMINEX ELECTRO CABLE

Modelos en **PlantUML** (`.puml`) listos para renderizar en PNG, SVG o PDF.
Todos están validados: renderizan sin error de sintaxis.

## Cómo generarlos

**Opción 1 — Extensión de VS Code (recomendada)**
Instala *PlantUML* (jebbs) + *Graphviz*. Ctrl+Shift+P → `PlantUML: Export Current Diagram`.

**Opción 2 — Extensión *PlantUML Server* (sin Java ni Graphviz)**
Renderiza contra un servidor PlantUML. Es la vía más rápida en equipos sin JDK.

**Opción 3 — Online**
Pega el contenido en <https://www.plantuml.com/plantuml/uml/> y exporta.

**Opción 4 — Línea de comandos (requiere Java 17 y Graphviz)**
```
java -jar plantuml.jar -tsvg -tpdf docs/uml/*.puml
```

> **Enterprise Architect:** los archivos `.puml` se abren directamente con el
> complemento *PlantUML*, o se recrean manualmente con los mismos elementos.
> Cada lifeline lleva el nombre real del componente (actor, archivo, capa y tabla)
> para que la numeración de los mensajes sea fácil de defender ante lajury.

## Paleta aplicada a todos los diagramas

| Uso            | Color     | Hex       |
| -------------- | --------- | --------- |
| Verde Luminex  | acento    | `#B0CE1D` |
| Azul Luminex   | estructura| `#0A4453` |
| Fondo de nodo  | relleno   | `#EEF4F5` |

## Índice de diagramas

| Archivo                                  | Tipo        | Ubicación en el documento                     | Requisitos que cubre |
| ---------------------------------------- | ----------- | --------------------------------------------- | -------------------- |
| `01-diagrama-casos-de-uso.puml`          | Casos de uso| Cap. III — Diagrama de Casos de uso           | RF-001 … RF-018      |
| `02-actividades-inicio-sesion.puml`      | Actividades | Cap. III — Diseño de interfaces (Login)        | RF-014               |
| `03-actividades-registrar-producto.puml` | Actividades | Cap. III — Diagrama de secuencias              | RF-001, RF-004       |
| `04-actividades-registrar-venta.puml`     | Actividades | Cap. III — Diagrama de secuencias              | RF-006 … RF-011      |
| `05-actividades-registrar-compra.puml`    | Actividades | Cap. III — Diagrama de secuencias              | RF-016, RF-018       |
| `06-actividades-control-inventario.puml` | Actividades | Cap. III — Requerimientos (RF-004)             | RF-004               |
| `07-sec-autenticacion.puml`              | Secuencia   | Cap. III — Login                               | RF-014, RNF-001      |
| `08-sec-registrar-usuario.puml`          | Secuencia   | Cap. III — Registrar Usuario                   | RF-013, RF-015       |
| `09-sec-registrar-proveedor.puml`        | Secuencia   | Cap. III — Registrar Proveedor                 | RF-017               |
| `10-sec-registrar-cliente.puml`          | Secuencia   | Cap. III — Registrar Cliente                   | RF-011               |
| `11-sec-registrar-producto.puml`         | Secuencia   | Cap. III — Registrar Producto                  | RF-001, RF-004       |
| `12-sec-registrar-nueva-venta.puml`      | Secuencia   | Cap. III — Registrar Nueva Venta               | RF-006 … RF-011      |
| `13-sec-registrar-compra.puml`           | Secuencia   | Cap. III — Diagrama de secuencias              | RF-016, RF-018       |
| `14-erd-diseno-base-datos.puml`          | ERD         | Cap. III — Figura 6: Diseño de BDD             | RF-001 … RF-018      |
| `15-clases-dominio.puml`                 | Clases      | Cap. III — Modelo de dominio                   | RF-001 … RF-018      |
| `16-actividades-generar-reportes.puml`   | Actividades | Cap. III — Módulo de reportes                  | RF-012               |
| `17-sec-generar-reportes.puml`           | Secuencia   | Cap. III — Módulo de reportes                  | RF-012, RNF-003      |

> **Nota sobre RF-012:** el documento de grado numera los requisitos como
> `RF-011` → `RF-013`, dejando `RF-012` sin definir. Se propone usar ese código
> para el **módulo de reportes y sus exportaciones**, cerrando la brecha. Si el
> jury prefiere otra numeración, basta renombrar las menciones en estos dos
> diagramas.

## Pruebas automatizadas

Las pruebas se ejecutan con **Vitest** y respaldan la evidencia del capítulo de
verificación y pruebas.

| Comando                     | Propósito                                              |
| --------------------------- | ------------------------------------------------------ |
| `npm test`                  | Ejecuta la suite una vez (35 pruebas).                 |
| `npm run test:watch`        | Modo interactivo durante el desarrollo.               |
| `npm run test:coverage`     | Genera el reporte de cobertura en `coverage/`.         |

| Archivo de prueba               | Tipo           | Qué verifica                                                        |
| ------------------------------- | -------------- | -------------------------------------------------------------------- |
| `tests/reportes.test.ts`        | Caja blanca    | Agregaciones, rango de fechas, valoración de inventario y CSV.      |
| `tests/api-reportes.test.ts`    | Caja negra     | Autorización (401/403), validación de parámetros, JSON y CSV.       |

Cobertura medida: `lib/reportes.ts` 100 % y `app/api/reportes/route.ts` 100 %
de líneas.

## Trazabilidad con el código

Cada lifeline del diagrama corresponde a un archivo real del sistema:

| En los diagramas            | Archivo en el proyecto                          |
| -------------------------- | ----------------------------------------------- |
| Navegador / Formulario …   | `app/dashboard/**/components/*Table.tsx`, `*Form.tsx` |
| API … (Route Handler)      | `app/api/**/route.ts`                           |
| Control de Acceso          | `lib/api.ts` (`requireSession`, `requireAdmin`) |
| Servicio JWT               | `lib/jwt.ts`, `proxy.ts`                        |
| Lógica de reportes         | `lib/reportes.ts` (agregaciones y CSV)          |
| Prisma ORM                 | `lib/prisma.ts`, `prisma/schema.prisma`         |
| PostgreSQL                 | base de datos del proyecto                      |
| Pruebas                    | `tests/*.test.ts`, `vitest.config.mts`          |
