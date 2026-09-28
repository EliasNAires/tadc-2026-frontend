import { useEffect, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { defaultLeafletIcon } from '@/lib/leafletIcon'
import { reverseGeocode, roundCoordinate } from '@/lib/geocoding'

const DEFAULT_CENTER: [number, number] = [-34.6037, -58.3816]
const DEFAULT_ZOOM = 12
const CARTO_API_KEY = import.meta.env.VITE_CARTO_API_KEY
const CARTO_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png' +
  (CARTO_API_KEY ? `?key=${encodeURIComponent(CARTO_API_KEY)}` : '')

export type LocationSelection = {
  locationName: string
  latitude: number
  longitude: number
}

type LocationMapPickerProps = {
  value: LocationSelection | null
  onChange: (selection: LocationSelection) => void
  disabled?: boolean
}

function MapClickHandler({
  disabled,
  onPick,
}: {
  disabled?: boolean
  onPick: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click(event) {
      if (disabled) return
      onPick(event.latlng.lat, event.latlng.lng)
    },
  })
  return null
}

function MapViewSync({ position }: { position: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    if (!position) return
    map.setView(position, Math.max(map.getZoom(), 14))
  }, [map, position])
  return null
}
function MapResizeFix() {
  const map = useMap()
  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 0)
    const onResize = () => map.invalidateSize()
    window.addEventListener('resize', onResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [map])
  return null
}

export function LocationMapPicker({ value, onChange, disabled }: LocationMapPickerProps) {
  const [resolving, setResolving] = useState(false)
  const [markerPosition, setMarkerPosition] = useState<[number, number] | null>(
    value ? [value.latitude, value.longitude] : null,
  )

  async function handlePick(lat: number, lng: number) {
    const latitude = roundCoordinate(lat)
    const longitude = roundCoordinate(lng)
    setMarkerPosition([latitude, longitude])
    setResolving(true)
    try {
      const locationName = await reverseGeocode(latitude, longitude)
      onChange({ locationName, latitude, longitude })
    } finally {
      setResolving(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Hacé click en el mapa para fijar el punto de la actividad.
      </p>
      <div
        className="h-72 overflow-hidden rounded-lg border border-border sm:h-80"
        role="application"
        aria-label="Mapa de ubicación"
      >
        <MapContainer
          center={markerPosition ?? DEFAULT_CENTER}
          zoom={markerPosition ? 14 : DEFAULT_ZOOM}
          scrollWheelZoom
          className="h-full w-full"
        >
          {/* Sin VITE_CARTO_API_KEY, CARTO sirve los tiles con la marca "API key required". */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url={CARTO_TILE_URL}
          />
          <MapResizeFix />
          <MapViewSync position={markerPosition} />
          <MapClickHandler disabled={disabled || resolving} onPick={handlePick} />
          {markerPosition ? (
            <Marker position={markerPosition} icon={defaultLeafletIcon} />
          ) : null}
        </MapContainer>
      </div>
      {resolving ? (
        <p className="text-xs font-medium text-muted-foreground">Resolviendo dirección…</p>
      ) : value ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
            Lugar elegido
          </p>
          <p className="text-sm font-medium text-emerald-950">{value.locationName}</p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Sin punto seleccionado</p>
      )}
    </div>
  )
}
