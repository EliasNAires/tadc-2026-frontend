import { httpClients, type HttpClientFactory } from '@/lib/httpClientFactory'
import type { Coordinates, ReverseGeocodeProvider } from '../types'

const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse'
const USER_AGENT = 'PlanCast/1.0 (tadc-2026-frontend)'

type NominatimReverseResponse = {
  display_name?: string
}

function formatDisplayName(displayName: string): string {
  return displayName.split(',').slice(0, 2).join(',').trim()
}

/** Adaptador Nominatim (OSM). Requiere User-Agent identificable (política de uso). */
export class NominatimReverseGeocodeProvider implements ReverseGeocodeProvider {
  readonly id = 'nominatim'

  constructor(private readonly http: HttpClientFactory = httpClients) {}

  async resolve(coords: Coordinates): Promise<string | null> {
    const { latitude, longitude } = coords
    const res = await this.http.fetch(
      `${NOMINATIM_REVERSE_URL}?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'es',
          'User-Agent': USER_AGENT,
        },
      },
    )

    if (!res.ok) {
      return null
    }

    const data = (await res.json()) as NominatimReverseResponse
    const label = data.display_name ? formatDisplayName(data.display_name) : ''
    return label || null
  }
}
