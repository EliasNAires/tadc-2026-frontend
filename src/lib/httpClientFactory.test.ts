import { afterEach, describe, expect, it, vi } from 'vitest'

import { HttpClientFactory } from './httpClientFactory'

describe('HttpClientFactory', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('usa 10000 ms si la variable no está o es inválida', () => {
    vi.stubEnv('VITE_HTTP_TIMEOUT_MS', '')
    const client = new HttpClientFactory().createAxios()
    expect(client.defaults.timeout).toBe(10_000)
  })

  it('lee VITE_HTTP_TIMEOUT_MS cuando es un entero positivo', () => {
    vi.stubEnv('VITE_HTTP_TIMEOUT_MS', '5000')
    const client = new HttpClientFactory().createAxios()
    expect(client.defaults.timeout).toBe(5000)
  })

  it('aplica el timeout a fetch si no hay signal', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response())
    vi.stubGlobal('fetch', fetchMock)

    await new HttpClientFactory(250).fetch('https://example.test')

    expect(fetchMock).toHaveBeenCalledOnce()
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })
})
