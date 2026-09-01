import { NominatimReverseGeocodeProvider } from './providers/nominatimReverseGeocodeProvider'
import { ReverseGeocodeService } from './reverseGeocodeService'

export type { Coordinates, ReverseGeocodeProvider } from './types'
export { roundCoordinate } from './coordinates'
export { ReverseGeocodeService } from './reverseGeocodeService'
export { NominatimReverseGeocodeProvider } from './providers/nominatimReverseGeocodeProvider'

const defaultReverseGeocodeService = new ReverseGeocodeService([
  new NominatimReverseGeocodeProvider(),
])

/** API de aplicación: reverse geocoding con failover entre proveedores configurados. */
export function reverseGeocode(latitude: number, longitude: number): Promise<string> {
  return defaultReverseGeocodeService.resolve({ latitude, longitude })
}
