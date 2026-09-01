export function roundCoordinate(value: number): number {
  return Math.round(value * 10000) / 10000
}
