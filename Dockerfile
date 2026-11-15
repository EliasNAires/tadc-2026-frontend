# Multi-stage: build SPA, then serve with Nginx
FROM node:22-alpine AS frontend-build

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY public ./public
COPY src ./src

# Empty = same origin; Nginx proxies /api
ARG VITE_API_BASE_URL=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ARG VITE_HTTP_TIMEOUT_MS=10000
ENV VITE_HTTP_TIMEOUT_MS=$VITE_HTTP_TIMEOUT_MS
ARG VITE_CARTO_API_KEY=
ENV VITE_CARTO_API_KEY=$VITE_CARTO_API_KEY

ARG VITE_SEARCH_TELEMETRY=false
ENV VITE_SEARCH_TELEMETRY=$VITE_SEARCH_TELEMETRY

RUN npm run build

FROM nginx:1.27-alpine

ARG NGINX_CONF=nginx.local.conf
COPY nginx/ /tmp/nginx/
RUN mkdir -p /etc/nginx/snippets \
	&& cp /tmp/nginx/nginx.common.conf /etc/nginx/snippets/nginx.common.conf \
	&& cp "/tmp/nginx/${NGINX_CONF}" /etc/nginx/conf.d/default.conf \
	&& rm -rf /tmp/nginx
COPY --from=frontend-build /app/dist /usr/share/nginx/html

EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]
