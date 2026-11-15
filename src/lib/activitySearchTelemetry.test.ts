import { SpanKind, SpanStatusCode } from '@opentelemetry/api'
import { ExportResultCode } from '@opentelemetry/core'
import type { ReadableSpan } from '@opentelemetry/sdk-trace-base'
import { keepPreviousData, QueryClient, QueryObserver } from '@tanstack/react-query'
import { AxiosError, AxiosHeaders, CanceledError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { traceActivitySearch, traceCachedActivitySearch } from './activitySearchTelemetry'

/**
 * F-036: spans de la búsqueda sin Collector. El exportador OTLP se reemplaza por uno en memoria y
 * el procesador por lotes por uno sincrónico, así cada span terminado se puede inspeccionar enseguida.
 */
const otel = vi.hoisted(() => ({ exported: [] as ReadableSpan[], collectorDown: false }))

vi.mock('@opentelemetry/exporter-trace-otlp-proto', () => ({
  OTLPTraceExporter: class {
    export(spans: ReadableSpan[], done: (result: { code: number }) => void) {
      if (otel.collectorDown) {
        done({ code: ExportResultCode.FAILED })
        return
      }
      otel.exported.push(...spans)
      done({ code: ExportResultCode.SUCCESS })
    }
    shutdown() {
      return Promise.resolve()
    }
    forceFlush() {
      return Promise.resolve()
    }
  },
}))

vi.mock('@opentelemetry/sdk-trace-web', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@opentelemetry/sdk-trace-web')>()
  return { ...actual, BatchSpanProcessor: actual.SimpleSpanProcessor }
})

type Page = { items: string[] }
type Request = (headers?: Record<string, string>) => Promise<Page>

function deferred() {
  let resolve!: (page: Page) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<Page>((ok, fail) => {
    resolve = ok
    reject = fail
  })
  return { promise, resolve, reject }
}

function search(client: QueryClient, key: string, request: Request) {
  const queryKey = ['activities', 'search', key]
  return client.fetchQuery({
    queryKey,
    queryFn: () => traceActivitySearch(client.getQueryCache(), queryKey, request),
    retry: false,
  })
}

function spansNamed(name: string) {
  return otel.exported.filter((span) => span.name === name)
}

function parentId(span: ReadableSpan) {
  return span.parentSpanContext?.spanId
}

function serverError() {
  const response = {
    status: 500,
    statusText: 'Internal Server Error',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
  return new AxiosError('fail', 'ERR_BAD_RESPONSE', response.config, undefined, response)
}

describe('telemetría de la búsqueda (F-036)', () => {
  let client: QueryClient

  beforeEach(() => {
    otel.exported.length = 0
    otel.collectorDown = false
    vi.stubEnv('VITE_SEARCH_TELEMETRY', 'true')
    vi.stubEnv('VITE_API_BASE_URL', '')
    client = new QueryClient()
  })

  afterEach(() => {
    client.clear()
    vi.unstubAllEnvs()
  })

  it('Deshabilitada: la búsqueda funciona igual, sin headers ni spans', async () => {
    vi.stubEnv('VITE_SEARCH_TELEMETRY', 'false')
    const request = vi.fn<Request>().mockResolvedValue({ items: ['a'] })

    await expect(search(client, 'off', request)).resolves.toEqual({ items: ['a'] })

    expect(request).toHaveBeenCalledWith()
    expect(otel.exported).toHaveLength(0)
  })

  it('API en otro origen: no propaga traceparent ni crea spans', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.tercero.example')
    const request = vi.fn<Request>().mockResolvedValue({ items: [] })

    await search(client, 'tercero', request)

    expect(request).toHaveBeenCalledWith()
    expect(otel.exported).toHaveLength(0)
  })

  it('Exitosa: un span de interacción y un intento HTTP hijo, con traceparent del intento', async () => {
    const request = vi.fn<Request>().mockResolvedValue({ items: [] })

    await search(client, 'ok', request)

    const [ui] = spansNamed('activities.search.ui')
    const [attempt] = spansNamed('GET /api/activities')
    expect(ui.status.code).toBe(SpanStatusCode.UNSET)
    expect(attempt.kind).toBe(SpanKind.CLIENT)
    expect(parentId(attempt)).toBe(ui.spanContext().spanId)
    expect(attempt.attributes['http.response.status_code']).toBe(200)
    const { traceId, spanId } = attempt.spanContext()
    expect(request.mock.calls[0][0]).toEqual({ traceparent: `00-${traceId}-${spanId}-01` })
  })

  // Simula el exportador fallando; con el Collector detenido de verdad se verificó en Chrome (F-036).
  it('Exportación fallida: la búsqueda igual devuelve los resultados', async () => {
    otel.collectorDown = true
    const request = vi.fn<Request>().mockResolvedValue({ items: ['a', 'b'] })

    await expect(search(client, 'down', request)).resolves.toEqual({ items: ['a', 'b'] })
  })

  it('Error del servidor: el intento y la interacción quedan en error, con el status HTTP', async () => {
    const request = vi.fn<Request>().mockRejectedValue(serverError())

    await expect(search(client, 'error', request)).rejects.toBeInstanceOf(AxiosError)

    const [ui] = spansNamed('activities.search.ui')
    const [attempt] = spansNamed('GET /api/activities')
    expect(attempt.status.code).toBe(SpanStatusCode.ERROR)
    expect(attempt.attributes['http.response.status_code']).toBe(500)
    expect(ui.status.code).toBe(SpanStatusCode.ERROR)
  })

  it('Cancelación de axios: termina los spans sin marcarlos como error', async () => {
    const request = vi.fn<Request>().mockRejectedValue(new CanceledError())

    await expect(search(client, 'cancel', request)).rejects.toBeInstanceOf(CanceledError)

    const [ui] = spansNamed('activities.search.ui')
    const [attempt] = spansNamed('GET /api/activities')
    expect(attempt.status.code).toBe(SpanStatusCode.UNSET)
    expect(ui.status.code).toBe(SpanStatusCode.UNSET)
  })

  it('Cancelación de React Query: la interacción termina aunque la request siga en vuelo', async () => {
    const pending = deferred()
    const queryKey = ['activities', 'search', 'rq-cancel']
    const fetching = client.fetchQuery({
      queryKey,
      queryFn: () => traceActivitySearch(client.getQueryCache(), queryKey, () => pending.promise),
      retry: false,
    })

    await client.cancelQueries({ queryKey })
    await expect(fetching).rejects.toBeDefined()

    const [ui] = spansNamed('activities.search.ui')
    expect(ui).toBeDefined()
    expect(ui.status.code).toBe(SpanStatusCode.UNSET)
    pending.resolve({ items: [] })
  })

  it('Simultáneas: cada búsqueda tiene su traza y su intento cuelga de su propia interacción', async () => {
    const first = deferred()
    const second = deferred()

    const both = Promise.all([
      search(client, 'uno', () => first.promise),
      search(client, 'dos', () => second.promise),
    ])
    second.resolve({ items: ['2'] })
    first.resolve({ items: ['1'] })
    await both

    const ui = spansNamed('activities.search.ui')
    const attempts = spansNamed('GET /api/activities')
    expect(ui).toHaveLength(2)
    expect(new Set(ui.map((span) => span.spanContext().traceId)).size).toBe(2)
    for (const attempt of attempts) {
      const parent = ui.find((span) => span.spanContext().spanId === parentId(attempt))
      expect(parent?.spanContext().traceId).toBe(attempt.spanContext().traceId)
    }
  })

  it('keepPreviousData: el span de la búsqueda nueva cierra con su respuesta, no al mostrar los datos anteriores', async () => {
    const pending = deferred()
    const options = (key: string, request: Request) => {
      const queryKey = ['activities', 'search', key]
      return {
        queryKey,
        queryFn: () => traceActivitySearch(client.getQueryCache(), queryKey, request),
        placeholderData: keepPreviousData,
        retry: false,
      }
    }
    const observer = new QueryObserver<Page>(
      client,
      options('previa', async () => ({ items: ['previa'] })),
    )
    const unsubscribe = observer.subscribe(() => {})
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual({ items: ['previa'] }))

    observer.setOptions(options('nueva', () => pending.promise))
    await vi.waitFor(() => expect(observer.getCurrentResult().fetchStatus).toBe('fetching'))

    expect(observer.getCurrentResult().isPlaceholderData).toBe(true)
    expect(observer.getCurrentResult().data).toEqual({ items: ['previa'] })
    expect(spansNamed('activities.search.ui')).toHaveLength(1)

    pending.resolve({ items: ['nueva'] })
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual({ items: ['nueva'] }))

    const ui = spansNamed('activities.search.ui')
    expect(ui).toHaveLength(2)
    expect(ui[1].status.code).toBe(SpanStatusCode.UNSET)
    unsubscribe()
  })

  it('Recarga en segundo plano: un refetch de la misma query abre una interacción nueva', async () => {
    const request = vi.fn<Request>().mockResolvedValue({ items: [] })
    const queryKey = ['activities', 'search', 'refetch']
    const queryFn = () => traceActivitySearch(client.getQueryCache(), queryKey, request)

    await client.fetchQuery({ queryKey, queryFn })
    await client.refetchQueries({ queryKey })

    const ui = spansNamed('activities.search.ui')
    expect(ui).toHaveLength(2)
    expect(ui[0].spanContext().traceId).not.toBe(ui[1].spanContext().traceId)
    expect(spansNamed('GET /api/activities')).toHaveLength(2)
  })

  it('Caché: registra la interacción servida desde caché sin inventar un intento HTTP', () => {
    traceCachedActivitySearch()

    const [ui] = spansNamed('activities.search.ui')
    expect(ui.attributes['plancast.search.source']).toBe('cache')
    expect(spansNamed('GET /api/activities')).toHaveLength(0)
  })

  it('Atributos acotados: solo claves permitidas y ruta sin query string', async () => {
    await search(client, 'Palermo', vi.fn<Request>().mockResolvedValue({ items: [] }))
    traceCachedActivitySearch()

    // Agregar un atributo nuevo obliga a revisar acá que no lleve filtros, tokens ni datos personales.
    const allowed = [
      'http.request.method',
      'url.path',
      'http.response.status_code',
      'plancast.search.source',
    ]
    const keys = otel.exported.flatMap((span) => Object.keys(span.attributes))
    expect(keys.length).toBeGreaterThan(0)
    expect(keys.filter((key) => !allowed.includes(key))).toEqual([])
    const [attempt] = spansNamed('GET /api/activities')
    expect(attempt.attributes['url.path']).toBe('/api/activities')
  })
})
