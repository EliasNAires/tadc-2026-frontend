import { context, SpanKind, SpanStatusCode, trace, type Span } from '@opentelemetry/api'
import { W3CTraceContextPropagator } from '@opentelemetry/core'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto'
import { resourceFromAttributes } from '@opentelemetry/resources'
import { BatchSpanProcessor, WebTracerProvider } from '@opentelemetry/sdk-trace-web'
import type { QueryCache, QueryKey } from '@tanstack/react-query'
import axios from 'axios'

let provider: WebTracerProvider | undefined
const propagator = new W3CTraceContextPropagator()
const searches = new WeakMap<object, Span>()

function tracer() {
  provider ??= new WebTracerProvider({
    resource: resourceFromAttributes({
      'service.name': 'plancast-web',
      'service.version': '0.1.0',
      'deployment.environment.name': 'local',
    }),
    spanProcessors: [
      new BatchSpanProcessor(
        new OTLPTraceExporter({
          url: new URL('/otel/v1/traces', window.location.origin).href,
        }),
      ),
    ],
  })
  return provider.getTracer('plancast.activities')
}

export function traceCachedActivitySearch() {
  if (import.meta.env.VITE_SEARCH_TELEMETRY !== 'true') return
  tracer()
    .startSpan('activities.search.ui', {
      attributes: { 'plancast.search.source': 'cache' },
    })
    .end()
}

export async function traceActivitySearch<T>(
  cache: QueryCache,
  key: QueryKey,
  request: (headers?: Record<string, string>) => Promise<T>,
): Promise<T> {
  if (import.meta.env.VITE_SEARCH_TELEMETRY !== 'true') return request()
  const apiOrigin = new URL(import.meta.env.VITE_API_BASE_URL || '/', window.location.origin).origin
  if (apiOrigin !== window.location.origin) return request()
  const query = cache.find({ queryKey: key, exact: true })
  if (!query) return request()

  let search = searches.get(query)
  if (!search) {
    const operation = tracer().startSpan('activities.search.ui')
    search = operation
    searches.set(query, operation)
    const unsubscribe = cache.subscribe((event) => {
      if (event.query !== query) return
      // Termina cuando la query deja de buscar: éxito, error o una cancelación de React Query,
      // que restaura el estado anterior sin pasar por 'success' ni 'error'.
      if (
        event.type !== 'removed' &&
        (event.type !== 'updated' || event.query.state.fetchStatus !== 'idle')
      )
        return
      if (
        event.type === 'updated' &&
        event.action.type === 'error' &&
        !axios.isCancel(event.action.error) &&
        event.action.error?.constructor.name !== 'CancelledError'
      ) {
        operation.setStatus({ code: SpanStatusCode.ERROR })
      }
      operation.end()
      searches.delete(query)
      unsubscribe()
    })
  }

  const parent = trace.setSpan(context.active(), search)
  const attempt = tracer().startSpan(
    'GET /api/activities',
    {
      kind: SpanKind.CLIENT,
      attributes: { 'http.request.method': 'GET', 'url.path': '/api/activities' },
    },
    parent,
  )
  const headers: Record<string, string> = {}
  propagator.inject(trace.setSpan(parent, attempt), headers, {
    set: (carrier, name, value) => {
      carrier[name] = value
    },
  })
  try {
    const data = await request(headers)
    attempt.setAttribute('http.response.status_code', 200)
    return data
  } catch (error) {
    if (!axios.isCancel(error)) {
      attempt.setStatus({ code: SpanStatusCode.ERROR })
      if (axios.isAxiosError(error) && error.response) {
        attempt.setAttribute('http.response.status_code', error.response.status)
      }
    }
    throw error
  } finally {
    attempt.end()
  }
}
