import { formatLocationFallback } from './formatLocationFallback'
import type { Coordinates, ReverseGeocodeProvider } from './types'

/**
 * Orquesta uno o más proveedores de reverse geocoding (failover en orden).
 * Si todos fallan, devuelve un label de coordenadas.
 */
export class ReverseGeocodeService {
  constructor(private readonly providers: readonly ReverseGeocodeProvider[]) {}

  async resolve(coords: Coordinates): Promise<string> {
    for (const provider of this.providers) {
      try {
        const label = await provider.resolve(coords)
        if (label) {
          return label
        }
      } catch {
        /* siguiente proveedor */
      }
    }
    return formatLocationFallback(coords)
  }
}
