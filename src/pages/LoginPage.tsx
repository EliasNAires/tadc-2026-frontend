import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { getApiErrorMessage, loginRequest } from '@/lib/api'
import { normalizeEmail } from '@/lib/email'
import { fieldErrorProps } from '@/lib/form'

type LoginFormValues = {
  email: string
  password: string
}

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const rawRedirect = searchParams.get('redirect') || '/'
  const redirect = rawRedirect.startsWith('/login') ? '/' : rawRedirect

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })

  if (isAuthenticated) {
    return <Navigate to={redirect} replace />
  }

  async function onSubmit({ email, password }: LoginFormValues) {
    try {
      const data = await loginRequest(normalizeEmail(email), password)
      login(data.token, data.user)
      navigate(redirect, { replace: true })
    } catch (err) {
      setError('root.server', { message: getApiErrorMessage(err, 'No se pudo iniciar sesión') })
    }
  }

  const serverError = errors.root?.server?.message

  const registerHref =
    redirect && redirect !== '/'
      ? `/register?redirect=${encodeURIComponent(redirect)}`
      : '/register'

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
            <CardTitle>Ingresar</CardTitle>
            <CardDescription>Usá tu email y contraseña de PlanCast.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
              <FormField label="Email" htmlFor="email" error={errors.email?.message}>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="vos@ejemplo.com"
                  {...register('email', {
                    validate: (value) => value.trim().length > 0 || 'Ingresá tu email.',
                  })}
                  {...fieldErrorProps('email', errors.email?.message)}
                  required
                />
              </FormField>
              <FormField label="Contraseña" htmlFor="password" error={errors.password?.message}>
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  {...register('password', { required: 'Ingresá tu contraseña.' })}
                  {...fieldErrorProps('password', errors.password?.message)}
                  required
                />
              </FormField>
              {serverError ? (
                <p className="text-sm text-destructive" role="alert">
                  {serverError}
                </p>
              ) : null}
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Ingresando…' : 'Ingresar'}
              </Button>
              <p className="text-sm text-muted-foreground">
                ¿No tenés cuenta?{' '}
                <Link to={registerHref} className="font-medium text-primary">
                  Registrate
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
