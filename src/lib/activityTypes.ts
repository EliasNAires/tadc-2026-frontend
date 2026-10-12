export type ActivityType = 'AIRE_LIBRE' | 'TECHADA' | 'MIXTA'

export const ACTIVITY_TYPES: ActivityType[] = ['AIRE_LIBRE', 'TECHADA', 'MIXTA']

export const ACTIVITY_TYPE_LABEL: Record<ActivityType, string> = {
  AIRE_LIBRE: 'Al aire libre',
  TECHADA: 'Techada',
  MIXTA: 'Mixta',
}

/** La API tipa `activityType` como string: si llega un código desconocido, se muestra tal cual. */
export function formatActivityType(type: string): string {
  return ACTIVITY_TYPE_LABEL[type as ActivityType] ?? type
}
