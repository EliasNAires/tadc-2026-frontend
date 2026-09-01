import type { Coordinates } from './types'

export function formatLocationFallback(coords: Coordinates): string {
  return `Ubicación ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`
}
