import axios, { type AxiosInstance, type CreateAxiosDefaults } from 'axios'

const DEFAULT_HTTP_TIMEOUT_MS = 10_000

function readTimeoutMs(): number {
  const parsed = Number(import.meta.env.VITE_HTTP_TIMEOUT_MS)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_HTTP_TIMEOUT_MS
}

export class HttpClientFactory {
  constructor(private readonly timeoutMs = readTimeoutMs()) {}

  createAxios(config: CreateAxiosDefaults = {}): AxiosInstance {
    return axios.create({ ...config, timeout: this.timeoutMs })
  }

  fetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    return globalThis.fetch(input, {
      ...init,
      signal: init.signal ?? AbortSignal.timeout(this.timeoutMs),
    })
  }
}

export const httpClients = new HttpClientFactory()
