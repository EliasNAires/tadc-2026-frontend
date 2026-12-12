# PlanCast — Frontend

SPA de **PlanCast**, una aplicación para organizar actividades al aire libre con otras personas y decidir con el pronóstico si se pueden hacer. Si el clima deja de ser aceptable, el sistema avisa a los participantes, propone fechas alternativas y abre una votación.

Es el trabajo práctico de **Técnicas Avanzadas de Construcción de Software (TACS)**, UTN FRBA, segundo cuatrimestre de 2026. La API, la arquitectura y la documentación de diseño viven en el repositorio del backend, `tadc-2026`.

## Qué incluye

- **Explorar:** búsqueda paginada de actividades con filtros.
- **Actividades:** alta y edición con reglas de clima, ubicación elegida en un mapa (Leaflet + CARTO) con geocodificación inversa (Nominatim), detalle con pronóstico e inscripción por link de invitación.
- **Votaciones:** elección entre fechas alternativas cuando el clima no acompaña, con resultados.
- **Mis actividades y notificaciones**, con contador de no leídas.
- **Administración:** estadísticas de uso, estado de los proveedores de clima y gestión de roles.
- **Ajustes:** cada usuario elige qué proveedor de clima usa la aplicación.

## Puntos técnicos destacados

- **Estado del servidor con TanStack Query:** claves de consulta centralizadas, invalidación después de cada mutación y cancelación de la búsqueda anterior al cambiar de filtro.
- **Formularios con react-hook-form.**
- **Trazas desde el navegador con OpenTelemetry:** cada búsqueda genera un span que se exporta por OTLP y se une en Jaeger con la traza del backend.
- **Calidad:** tests con Vitest y Testing Library, oxlint, Prettier y CI en GitHub Actions que corre todo y publica la imagen en GHCR.
- **Despliegue:** imagen Nginx que sirve la SPA y hace de reverse proxy de `/api`, así la SPA y la API comparten origen.

## Stack

| Área                | Tecnología                                                    |
| ------------------- | ------------------------------------------------------------- |
| UI                  | React 19 + TypeScript                                         |
| Build               | Vite                                                          |
| Estilos             | Tailwind CSS 4, componentes al estilo shadcn/ui, lucide-react |
| Datos               | TanStack Query + axios                                        |
| Ruteo y formularios | React Router, react-hook-form                                 |
| Mapas               | Leaflet + react-leaflet                                       |
| Observabilidad      | OpenTelemetry Web                                             |
| Tests y calidad     | Vitest, Testing Library, oxlint, Prettier                     |
| Servidor            | Nginx                                                         |

## Cómo correrlo

Requisitos: Node.js 22 o superior.

```bash
npm install
npm run dev
```

La aplicación queda en `http://localhost:5173`. Vite redirige `/api` y `/actuator` a `http://localhost:8080`, así que hace falta la API corriendo en ese puerto (ver el README del backend). Para apuntar a otra URL, crear `.env.local` a partir de [`.env.example`](.env.example).

El **stack completo** (Nginx con esta SPA, API, MongoDB y observabilidad) se levanta desde el repositorio del backend con `deploy/compose.local.yml`, con los dos repositorios clonados uno al lado del otro.

## Comandos

| Comando                           | Qué hace                                             |
| --------------------------------- | ---------------------------------------------------- |
| `npm run dev`                     | Servidor de desarrollo                               |
| `npm run build`                   | Chequeo de tipos y build de producción               |
| `npm run preview`                 | Sirve el build de producción                         |
| `npm run test:run`                | Corre los tests una vez (`npm test` para modo watch) |
| `npm run lint`                    | oxlint                                               |
| `npm run format` / `format:check` | Prettier                                             |

## Estructura

```
src/pages/        Pantallas
src/components/   Componentes compartidos y de UI
src/hooks/        Consultas y mutaciones (TanStack Query)
src/lib/          Cliente HTTP, tipos, claves de consulta, geocodificación y telemetría
src/auth/         Sesión JWT y rutas protegidas
nginx/            Configuración de Nginx (local y con TLS)
```

## Diseño

El brandbook, los wireframes navegables y las decisiones de UI están en el repositorio del backend, en `docs/frontend/` ([detalle](docs/frontend/README.md)).

## Equipo

Proyecto grupal de:

- [Elias Aires](https://github.com/EliasNAires)
- [Constanza Serra](https://github.com/ConstanzaSerra)
- [Ezequiel Litvak](https://github.com/ketzeLitvak)
- [Facundo Puig](https://github.com/FacundoPuig)
- [Ignacio Pereda Hernández](https://github.com/ignacioperedah)
- [Luciano Buceta](https://github.com/LucianoB01)
- [Tomás Ferreyra](https://github.com/TomasIFerreyra)
