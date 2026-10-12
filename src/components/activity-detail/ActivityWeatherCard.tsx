import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTime, parseIsoDurationHours } from '@/lib/datetime'
import type { WeatherForecast } from '@/lib/types'
import {
  AlertTriangle,
  Bell,
  Cloud,
  CloudOff,
  CloudRain,
  Droplets,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react'

const WEATHER_EVALUATION_LABEL: Record<string, string> = {
  ACCEPTABLE: 'Acorde · Condiciones óptimas',
  UNFAVORABLE: 'No acorde · Clima desfavorable',
  UNAVAILABLE: 'Sin datos disponibles',
}

function getWeatherIcon(evaluation: string, rainProb: number) {
  if (evaluation === 'UNAVAILABLE') return <CloudOff className="h-6 w-6 text-slate-500" />
  if (rainProb > 40) return <CloudRain className="h-6 w-6 text-sky-600" />
  if (evaluation === 'UNFAVORABLE') return <AlertTriangle className="h-6 w-6 text-amber-600" />
  return <Sun className="h-6 w-6 text-amber-500" />
}

interface ActivityWeatherCardProps {
  weather: WeatherForecast | null
  weatherError: string | null
  minTemperature: number
  maxTemperature: number
  maxRainProbability: number
  maxWindSpeed: number
  warningAnticipation: string
}

export function ActivityWeatherCard({
  weather,
  weatherError,
  minTemperature,
  maxTemperature,
  maxRainProbability,
  maxWindSpeed,
  warningAnticipation,
}: ActivityWeatherCardProps) {
  const warningHours = parseIsoDurationHours(warningAnticipation)

  return (
    <Card className="overflow-hidden rounded-2xl border-border bg-card shadow-xs">
      <CardHeader className="border-b border-sky-100 bg-sky-50/70 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
              <Cloud className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                Pronóstico del Clima
              </CardTitle>
              <CardDescription className="text-xs font-medium text-slate-500">
                Monitoreo automático PlanCast
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        {weatherError ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-center text-xs font-semibold text-amber-900">
            <AlertTriangle className="mx-auto mb-1 h-5 w-5 text-amber-600" />
            <p>{weatherError}</p>
          </div>
        ) : weather ? (
          <>
            {/* Overall Evaluation Badge */}
            <div
              className={`flex items-center justify-between rounded-xl border p-3.5 ${
                weather.evaluation === 'ACCEPTABLE'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : weather.evaluation === 'UNFAVORABLE'
                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                    : 'border-slate-300 bg-slate-100 text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {getWeatherIcon(weather.evaluation, weather.rainProbability)}
                <div>
                  <p className="text-xs font-extrabold">
                    {WEATHER_EVALUATION_LABEL[weather.evaluation] ?? weather.evaluation}
                  </p>
                  <p className="text-[11px] font-medium text-slate-700">
                    Pronóstico para {formatDateTime(weather.forecastFor)}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-black text-slate-900">{weather.temperature}°C</span>
            </div>

            {/* Metrics Grid / Chips */}
            <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
              {/* Temperature Chip */}
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Thermometer className="h-4 w-4 text-amber-500" />
                  <div>
                    <p className="font-bold text-slate-900">Temperatura</p>
                    <p className="text-[11px] font-medium text-slate-600">
                      Permitido: {minTemperature}° – {maxTemperature}°C
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-slate-900 text-sm">
                  {weather.temperature}°C
                </span>
              </div>

              {/* Rain Probability Chip */}
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-sky-500" />
                  <div>
                    <p className="font-bold text-slate-900">Lluvia</p>
                    <p className="text-[11px] font-medium text-slate-600">
                      Máx permitido: {maxRainProbability}%
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-slate-900 text-sm">
                  {weather.rainProbability}%
                </span>
              </div>

              {/* Wind Speed Chip */}
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Wind className="h-4 w-4 text-indigo-500" />
                  <div>
                    <p className="font-bold text-slate-900">Viento</p>
                    <p className="text-[11px] font-medium text-slate-600">
                      Máx permitido: {maxWindSpeed} km/h
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-slate-900 text-sm">
                  {weather.windSpeed} km/h
                </span>
              </div>
            </div>

            {/* Weather Alert Window Callout */}
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs font-medium text-sky-950">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
              <div>
                {warningHours ? (
                  <span>
                    Te notificaremos con{' '}
                    <strong className="font-bold text-sky-950">{warningHours} horas</strong> de
                    anticipación si las condiciones empeoran.
                  </span>
                ) : (
                  <span>Te notificaremos automáticamente si el clima empeora.</span>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="py-4 text-center text-xs font-medium text-slate-500">Sin datos del clima</p>
        )}
      </CardContent>
    </Card>
  )
}
