export type Coordinates = {
  latitude: number
  longitude: number
}

/** Puerto de reverse geocoding: coords → nombre legible del lugar. */
export interface ReverseGeocodeProvider {
  readonly id: string
  resolve(coords: Coordinates): Promise<string | null>
}
