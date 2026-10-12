import { Controller, useForm, useWatch, type Control } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { LocationMapPicker, type LocationSelection } from '@/components/LocationMapPicker'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ACTIVITY_TYPE_LABEL, ACTIVITY_TYPES } from '@/lib/activityTypes'
import { useSaveActivity } from '@/hooks/queries/activities'
import { getApiErrorMessage } from '@/lib/api'
import {
  formatTimeOnly,
  isFutureLocalDateTime,
  localDateTimeToIso,
  toDatetimeLocalValue,
} from '@/lib/datetime'
import { fieldErrorProps } from '@/lib/form'
import type { ActivityDetail } from '@/lib/types'

function defaultScheduledAtLocal(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(18, 0, 0, 0)
  return toDatetimeLocalValue(date)
}

type ActivityFormValues = {
  title: string
  description: string
  activityType: string
  scheduledAtLocal: string
  minParticipants: number
  maxParticipants: number
  location: LocationSelection | null
  maxRainProbability: number
  maxWindSpeed: number
  minTemperature: number
  maxTemperature: number
  warningAnticipation: string
  joinClosesHoursBefore: number
  leaveClosesHoursBefore: number
  votingClosesHoursBefore: number
  requiredQuorum: number
  maxDaysAfter: number
  allowedFrom: string
  allowedTo: string
}

function toFormValues(initial?: ActivityDetail): ActivityFormValues {
  return {
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    activityType: initial?.activityType ?? ACTIVITY_TYPES[0],
    scheduledAtLocal: initial
      ? toDatetimeLocalValue(new Date(initial.scheduledAt))
      : defaultScheduledAtLocal(),
    minParticipants: initial?.minParticipants ?? 2,
    maxParticipants: initial?.maxParticipants ?? 12,
    location: initial
      ? {
          locationName: initial.locationName,
          latitude: initial.latitude,
          longitude: initial.longitude,
        }
      : null,
    maxRainProbability: initial?.maxRainProbability ?? 40,
    maxWindSpeed: initial?.maxWindSpeed ?? 30,
    minTemperature: initial?.minTemperature ?? 10,
    maxTemperature: initial?.maxTemperature ?? 32,
    warningAnticipation: initial?.warningAnticipation ?? 'PT24H',
    joinClosesHoursBefore: initial?.joinClosesHoursBefore ?? 12,
    leaveClosesHoursBefore: initial?.leaveClosesHoursBefore ?? 6,
    votingClosesHoursBefore: initial?.votingClosesHoursBefore ?? 6,
    requiredQuorum: initial?.requiredQuorum ?? 2,
    maxDaysAfter: initial?.maxDaysAfter ?? 7,
    allowedFrom: initial ? formatTimeOnly(initial.allowedFrom) : '08:00',
    allowedTo: initial ? formatTimeOnly(initial.allowedTo) : '20:00',
  }
}

const REQUIRED_MESSAGE = 'Completá este campo.'

// Con `valueAsNumber`, un input vacío llega como NaN.
function atLeast(min: number, message: string) {
  return (value: number) => (Number.isNaN(value) ? REQUIRED_MESSAGE : value >= min || message)
}

function requiredNumber(value: number) {
  return !Number.isNaN(value) || REQUIRED_MESSAGE
}

function futureDateTime(value: string) {
  if (!value) return 'Elegí la fecha y horario.'
  return isFutureLocalDateTime(value) || 'La fecha y horario tienen que ser posteriores a ahora.'
}

function QuorumHint({ control }: { control: Control<ActivityFormValues> }) {
  const [minParticipants, maxParticipants] = useWatch({
    control,
    name: ['minParticipants', 'maxParticipants'],
  })
  return (
    <>
      Cantidad mínima de votos para que la votación sea válida. Entre {minParticipants} y{' '}
      {maxParticipants} (mín. y máx. de participantes).
    </>
  )
}

type CreateActivityPageProps = {
  /** Actividad existente: el formulario arranca precargado y guardar hace PUT (F-020). */
  initial?: ActivityDetail
}

export function CreateActivityPage({ initial }: CreateActivityPageProps = {}) {
  const navigate = useNavigate()
  const isEdit = Boolean(initial)
  const saveMutation = useSaveActivity(initial?.externalId)
  const {
    control,
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ActivityFormValues>({
    defaultValues: toFormValues(initial),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })

  async function onSubmit({ location, ...values }: ActivityFormValues) {
    if (!location) return
    try {
      const body = {
        title: values.title.trim(),
        description: values.description.trim(),
        activityType: values.activityType.trim(),
        locationName: location.locationName,
        latitude: location.latitude,
        longitude: location.longitude,
        scheduledAt: localDateTimeToIso(values.scheduledAtLocal),
        minParticipants: values.minParticipants,
        maxParticipants: values.maxParticipants,
        warningAnticipation: values.warningAnticipation,
        joinClosesHoursBefore: values.joinClosesHoursBefore,
        leaveClosesHoursBefore: values.leaveClosesHoursBefore,
        votingClosesHoursBefore: values.votingClosesHoursBefore,
        requiredQuorum: values.requiredQuorum,
        maxRainProbability: values.maxRainProbability,
        minTemperature: values.minTemperature,
        maxTemperature: values.maxTemperature,
        maxWindSpeed: values.maxWindSpeed,
        maxDaysAfter: values.maxDaysAfter,
        allowedFrom: values.allowedFrom,
        allowedTo: values.allowedTo,
      }
      const saved = await saveMutation.mutateAsync(body)
      navigate(`/activities/${saved.externalId}`, { replace: true })
    } catch (err) {
      setError('root.server', {
        message: getApiErrorMessage(
          err,
          isEdit ? 'No se pudo guardar la actividad' : 'No se pudo crear la actividad',
        ),
      })
    }
  }

  const serverError = errors.root?.server?.message

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          {isEdit ? 'Editar actividad' : 'Crear actividad'}
        </h1>
        <p className="text-muted-foreground">
          {isEdit
            ? 'Modificá los datos y guardá los cambios.'
            : 'Completá cada grupo y publicá cuando esté listo.'}
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Card>
          <CardHeader>
            <CardTitle>1. Datos generales</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Título"
              htmlFor="title"
              className="sm:col-span-2"
              error={errors.title?.message}
            >
              <Input
                id="title"
                {...register('title', {
                  validate: (value) => value.trim().length > 0 || 'Ingresá un título.',
                })}
                {...fieldErrorProps('title', errors.title?.message)}
                required
              />
            </FormField>
            <FormField label="Descripción" htmlFor="description" className="sm:col-span-2">
              <Textarea id="description" {...register('description')} />
            </FormField>
            <FormField label="Tipo" htmlFor="activityType">
              <Select id="activityType" {...register('activityType')} required>
                {ACTIVITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {ACTIVITY_TYPE_LABEL[type]}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              label="Fecha y horario"
              htmlFor="scheduledAt"
              error={errors.scheduledAtLocal?.message}
            >
              <Input
                id="scheduledAt"
                type="datetime-local"
                min={toDatetimeLocalValue(new Date())}
                {...register('scheduledAtLocal', { validate: futureDateTime })}
                {...fieldErrorProps('scheduledAt', errors.scheduledAtLocal?.message)}
                required
              />
            </FormField>
            <FormField
              label="Mín. participantes"
              htmlFor="minParticipants"
              error={errors.minParticipants?.message}
            >
              <Input
                id="minParticipants"
                type="number"
                min={1}
                {...register('minParticipants', {
                  valueAsNumber: true,
                  validate: atLeast(1, 'Tiene que haber al menos 1 participante.'),
                  deps: ['maxParticipants', 'requiredQuorum'],
                })}
                {...fieldErrorProps('minParticipants', errors.minParticipants?.message)}
                required
              />
            </FormField>
            <FormField
              label="Máx. participantes"
              htmlFor="maxParticipants"
              error={errors.maxParticipants?.message}
            >
              <Input
                id="maxParticipants"
                type="number"
                min={1}
                {...register('maxParticipants', {
                  valueAsNumber: true,
                  validate: (value) => {
                    if (Number.isNaN(value)) return REQUIRED_MESSAGE
                    return (
                      value >= getValues('minParticipants') ||
                      'Tiene que ser mayor o igual al mínimo de participantes.'
                    )
                  },
                  deps: ['requiredQuorum'],
                })}
                {...fieldErrorProps('maxParticipants', errors.maxParticipants?.message)}
                required
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Ubicación</CardTitle>
            <CardDescription>
              Elegí el punto en el mapa. El nombre del lugar se obtiene automáticamente.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Controller
              control={control}
              name="location"
              rules={{
                validate: (value) =>
                  value !== null || 'Elegí un punto en el mapa antes de publicar.',
              }}
              render={({ field }) => (
                <LocationMapPicker
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.location?.message ? (
              <p className="text-sm text-destructive" role="alert">
                {errors.location.message}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. Condiciones de clima</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Prob. lluvia máx. (%)"
              htmlFor="maxRainProbability"
              error={errors.maxRainProbability?.message}
            >
              <Input
                id="maxRainProbability"
                type="number"
                min={0}
                max={100}
                {...register('maxRainProbability', {
                  valueAsNumber: true,
                  validate: (value) => {
                    if (Number.isNaN(value)) return REQUIRED_MESSAGE
                    return (value >= 0 && value <= 100) || 'Tiene que estar entre 0 y 100.'
                  },
                })}
                {...fieldErrorProps('maxRainProbability', errors.maxRainProbability?.message)}
                required
              />
            </FormField>
            <FormField
              label="Viento máx. (km/h)"
              htmlFor="maxWindSpeed"
              error={errors.maxWindSpeed?.message}
            >
              <Input
                id="maxWindSpeed"
                type="number"
                {...register('maxWindSpeed', { valueAsNumber: true, validate: requiredNumber })}
                {...fieldErrorProps('maxWindSpeed', errors.maxWindSpeed?.message)}
                required
              />
            </FormField>
            <FormField
              label="Temp. mín. (°C)"
              htmlFor="minTemperature"
              error={errors.minTemperature?.message}
            >
              <Input
                id="minTemperature"
                type="number"
                {...register('minTemperature', { valueAsNumber: true, validate: requiredNumber })}
                {...fieldErrorProps('minTemperature', errors.minTemperature?.message)}
                required
              />
            </FormField>
            <FormField
              label="Temp. máx. (°C)"
              htmlFor="maxTemperature"
              error={errors.maxTemperature?.message}
            >
              <Input
                id="maxTemperature"
                type="number"
                {...register('maxTemperature', { valueAsNumber: true, validate: requiredNumber })}
                {...fieldErrorProps('maxTemperature', errors.maxTemperature?.message)}
                required
              />
            </FormField>
            <FormField
              label="Avisarme con anticipación de"
              htmlFor="warningAnticipation"
              className="sm:col-span-2"
            >
              <Select id="warningAnticipation" {...register('warningAnticipation')}>
                <option value="PT12H">12 horas antes</option>
                <option value="PT24H">24 horas antes</option>
                <option value="PT48H">48 horas antes</option>
              </Select>
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>4. Plazos y votación</CardTitle>
            <CardDescription>
              Definí cuándo se cierran la inscripción, la baja y la votación, y cuántos votos hacen
              falta para resolverla.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Cierre de inscripción (hs antes)"
              htmlFor="joinClosesHoursBefore"
              error={errors.joinClosesHoursBefore?.message}
            >
              <Input
                id="joinClosesHoursBefore"
                type="number"
                min={1}
                {...register('joinClosesHoursBefore', {
                  valueAsNumber: true,
                  validate: atLeast(1, 'Tiene que ser al menos 1 hora.'),
                })}
                {...fieldErrorProps('joinClosesHoursBefore', errors.joinClosesHoursBefore?.message)}
                required
              />
            </FormField>
            <FormField
              label="Cierre de baja (hs antes)"
              htmlFor="leaveClosesHoursBefore"
              error={errors.leaveClosesHoursBefore?.message}
            >
              <Input
                id="leaveClosesHoursBefore"
                type="number"
                min={1}
                {...register('leaveClosesHoursBefore', {
                  valueAsNumber: true,
                  validate: atLeast(1, 'Tiene que ser al menos 1 hora.'),
                })}
                {...fieldErrorProps(
                  'leaveClosesHoursBefore',
                  errors.leaveClosesHoursBefore?.message,
                )}
                required
              />
            </FormField>
            <FormField
              label="Cierre de votación (hs antes)"
              htmlFor="votingClosesHoursBefore"
              error={errors.votingClosesHoursBefore?.message}
            >
              <Input
                id="votingClosesHoursBefore"
                type="number"
                min={1}
                {...register('votingClosesHoursBefore', {
                  valueAsNumber: true,
                  validate: atLeast(1, 'Tiene que ser al menos 1 hora.'),
                })}
                {...fieldErrorProps(
                  'votingClosesHoursBefore',
                  errors.votingClosesHoursBefore?.message,
                )}
                required
              />
            </FormField>
            <FormField
              label="Quórum requerido"
              htmlFor="requiredQuorum"
              hint={<QuorumHint control={control} />}
              error={errors.requiredQuorum?.message}
            >
              <Input
                id="requiredQuorum"
                type="number"
                min={1}
                aria-describedby="requiredQuorum-hint"
                {...register('requiredQuorum', {
                  valueAsNumber: true,
                  // Validación cliente (ADR-035): mismo rango que valida el backend, solo para dar
                  // feedback inmediato sin esperar el 400 — el backend sigue siendo quien lo garantiza.
                  validate: (value) => {
                    if (Number.isNaN(value)) return REQUIRED_MESSAGE
                    const minParticipants = getValues('minParticipants')
                    const maxParticipants = getValues('maxParticipants')
                    return (
                      (value >= minParticipants && value <= maxParticipants) ||
                      `El quórum requerido debe estar entre ${minParticipants} y ${maxParticipants}.`
                    )
                  },
                })}
                {...fieldErrorProps('requiredQuorum', errors.requiredQuorum?.message)}
                required
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>5. Reprogramación</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField
              label="Días máx. adelante"
              htmlFor="maxDaysAfter"
              error={errors.maxDaysAfter?.message}
            >
              <Input
                id="maxDaysAfter"
                type="number"
                min={1}
                {...register('maxDaysAfter', {
                  valueAsNumber: true,
                  validate: atLeast(1, 'Tiene que ser al menos 1 día.'),
                })}
                {...fieldErrorProps('maxDaysAfter', errors.maxDaysAfter?.message)}
                required
              />
            </FormField>
            <FormField
              label="Horario desde"
              htmlFor="allowedFrom"
              error={errors.allowedFrom?.message}
            >
              <Input
                id="allowedFrom"
                type="time"
                {...register('allowedFrom', { required: 'Elegí un horario.' })}
                {...fieldErrorProps('allowedFrom', errors.allowedFrom?.message)}
                required
              />
            </FormField>
            <FormField label="Horario hasta" htmlFor="allowedTo" error={errors.allowedTo?.message}>
              <Input
                id="allowedTo"
                type="time"
                {...register('allowedTo', { required: 'Elegí un horario.' })}
                {...fieldErrorProps('allowedTo', errors.allowedTo?.message)}
                required
              />
            </FormField>
          </CardContent>
        </Card>

        {serverError ? (
          <p className="text-sm text-destructive" role="alert">
            {serverError}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isEdit
              ? isSubmitting
                ? 'Guardando…'
                : 'Guardar cambios'
              : isSubmitting
                ? 'Publicando…'
                : 'Publicar actividad'}
          </Button>
          <Link
            to={initial ? `/activities/${initial.externalId}` : '/me/activities'}
            className="inline-flex h-10 items-center text-sm text-primary"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}
