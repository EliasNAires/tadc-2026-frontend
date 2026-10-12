import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { getApiErrorMessage, signupRequest } from '@/lib/api'
import { deriveUsernameFromEmail, isValidEmail, normalizeEmail } from '@/lib/email'
import { fieldErrorProps } from '@/lib/form'

const INVALID_EMAIL_MESSAGE = 'Ingresá un email válido, por ejemplo vos@ejemplo.com'

type RegisterFormValues = {
  email: string
  password: string
  phone: string
}

export function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect') || '/'

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    defaultValues: { email: '', password: '', phone: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })

  // El backend deriva el username de lo anterior a la `@` (ADR-039); lo anticipamos acá.
  const email = useWatch({ control, name: 'email' })
  const derivedUsername = deriveUsernameFromEmail(email)
  const emailTouched = email.trim().length > 0
  const emailInvalid = emailTouched && !isValidEmail(email)

  async function onSubmit({ email, password, phone }: RegisterFormValues) {
    try {
      // El rol lo fija el backend (siempre USER en el alta, ADR-038).
      const trimmedPhone = phone.trim()
      const data = await signupRequest({
        email: normalizeEmail(email),
        password,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      })
      login(data.token, data.user)
      navigate(redirect, { replace: true })
    } catch (err) {
      setError('root.server', { message: getApiErrorMessage(err, 'No se pudo registrar') })
    }
  }

  const serverError = errors.root?.server?.message

  const loginHref =
    redirect && redirect !== '/' ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login'

  return (
    <div className="grid min-h-screen lg:grid-cols-[45%_1fr]">
      <aside
        className="hidden items-center justify-center lg:flex"
        style={{ background: 'var(--brand-gradient)' }}
      >
        <img src="/logo.png" alt="PlanCast" className="max-h-40 w-auto" />
      </aside>
      <div className="flex items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md border-0 shadow-none">
          <CardHeader>
            <CardTitle>Crear cuenta</CardTitle>
            <CardDescription>
              Con tu email y una contraseña alcanza para empezar a usar PlanCast.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
              <FormField
                label="Email"
                htmlFor="email"
                invalid={emailInvalid}
                error={errors.email?.message}
                hint={
                  emailInvalid
                    ? INVALID_EMAIL_MESSAGE
                    : derivedUsername
                      ? `Tu nombre visible va a ser “${derivedUsername}”.`
                      : 'Tu nombre visible se arma con lo que va antes de la @.'
                }
              >
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="vos@ejemplo.com"
                  aria-invalid={emailInvalid || undefined}
                  aria-describedby="email-hint"
                  {...register('email', {
                    validate: (value) => isValidEmail(value) || INVALID_EMAIL_MESSAGE,
                  })}
                  {...fieldErrorProps('email', errors.email?.message)}
                  required
                />
              </FormField>
              <FormField label="Contraseña" htmlFor="password" error={errors.password?.message}>
                <PasswordInput
                  id="password"
                  autoComplete="new-password"
                  {...register('password', {
                    required: 'Ingresá una contraseña.',
                    minLength: {
                      value: 3,
                      message: 'La contraseña tiene que tener al menos 3 caracteres.',
                    },
                  })}
                  {...fieldErrorProps('password', errors.password?.message)}
                  required
                />
              </FormField>
              <FormField
                label={
                  <>
                    Teléfono <span className="text-muted-foreground">(opcional)</span>
                  </>
                }
                htmlFor="phone"
                error={errors.phone?.message}
              >
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+5491112345678"
                  {...register('phone', {
                    validate: (value) =>
                      value.trim() === '' ||
                      /^\+[1-9]\d{6,14}$/.test(value.trim()) ||
                      'Usá el formato internacional, ej. +5491112345678',
                  })}
                  {...fieldErrorProps('phone', errors.phone?.message)}
                />
              </FormField>
              {serverError ? (
                <p className="text-sm text-destructive" role="alert">
                  {serverError}
                </p>
              ) : null}
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Registrando…' : 'Registrarme'}
              </Button>
              <p className="text-sm text-muted-foreground">
                ¿Ya tenés cuenta?{' '}
                <Link to={loginHref} className="font-medium text-primary">
                  Ingresá
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
