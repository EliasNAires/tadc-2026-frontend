# PlanCast Frontend

Frontend de PlanCast construido con React, TypeScript y Vite.

## Requisitos

- Node.js 22 o superior
- npm
- Para la ejecución completa: Docker y Docker Compose

## Desarrollo local

Instalar las dependencias:

```bash
npm install
```

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

Durante el desarrollo, Vite redirige las solicitudes a `/api` y `/actuator` hacia el backend local en `http://localhost:8080`.
Por eso, para utilizar la aplicación completamente, el backend debe estar levantado en ese puerto.

### URL del backend

Por defecto, el frontend usa rutas relativas y el proxy de Vite. Si se necesita configurar una URL explícita para la API, crear un archivo `.env.local` en la raíz:

```env
VITE_API_BASE_URL=http://localhost:8080
```

También puede usarse [.env.example](.env.example) como referencia.

## Ejecución con Docker Compose

El archivo [compose.yaml](compose.yaml) levanta el backend y el frontend juntos. Por defecto, espera encontrar el proyecto backend en `../tadc-2026/spring-boot-app`.

Desde la raíz de este repositorio, ejecutar:

```bash
docker compose up --build
```

La aplicación estará disponible en `http://localhost`.

El frontend se sirve mediante Nginx en el puerto `80` y el backend en el puerto `8080`.

### Cambiar rutas o puertos

Si el backend está en otra ubicación, configurar `API_BUILD_CONTEXT`:

```bash
API_BUILD_CONTEXT=../ruta/al/backend docker compose up --build
```

Para cambiar el puerto del frontend o del backend:

```bash
FRONTEND_PORT=3000 SERVER_PORT=8081 docker compose up --build
```

En Windows PowerShell:

```powershell
$env:API_BUILD_CONTEXT="..\ruta\al\backend"
$env:FRONTEND_PORT="3000"
$env:SERVER_PORT="8081"
docker compose up --build
```

## Otros comandos

Construir la aplicación para producción:

```bash
npm run build
```

Previsualizar el build de producción:

```bash
npm run preview
```

Ejecutar el linter:

```bash
npm run lint
```

Formatear el código con Prettier:

```bash
npm run format
```

Verificar el formato sin modificar archivos:

```bash
npm run format:check
```

## Documentación de diseño

La documentación de diseño UI está en el repo backend, según se indica en [docs/frontend/README.md](docs/frontend/README.md).
