import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getApiErrorMessage, signupRequest } from '@/lib/api'
import { deriveUsernameFromEmail, isValidEmail, normalizeEmail } from '@/lib/email'

export function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect') || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // El backend deriva el username de lo anterior a la `@` (ADR-039); lo anticipamos acá.
  const derivedUsername = deriveUsernameFromEmail(email)
  const emailTouched = email.trim().length > 0
  const emailInvalid = emailTouched && !isValidEmail(email)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!isValidEmail(email)) {
      setError('Ingresá un email válido, por ejemplo vos@ejemplo.com')
      return
    }
    setSubmitting(true)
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
      setError(getApiErrorMessage(err, 'No se pudo registrar'))
    } finally {
      setSubmitting(false)
    }
  }

  const loginHref =
    redirect && redirect !== '/'
      ? `/login?redirect=${encodeURIComponent(redirect)}`
      : '/login'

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
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="vos@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={emailInvalid || undefined}
                  aria-describedby="email-hint"
                  required
                />
                <p
                  id="email-hint"
                  className={
                    emailInvalid ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'
                  }
                >
                  {emailInvalid
                    ? 'Ingresá un email válido, por ejemplo vos@ejemplo.com'
                    : derivedUsername
                      ? `Tu nombre visible va a ser “${derivedUsername}”.`
                      : 'Tu nombre visible se arma con lo que va antes de la @.'}
                </p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm font-medium">
                  Contraseña
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    minLength={3}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="phone" className="text-sm font-medium">
                  Teléfono <span className="text-muted-foreground">(opcional)</span>
                </label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+5491112345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  pattern="^\+[1-9]\d{6,14}$"
                  title="Formato internacional, ej. +5491112345678"
                />
              </div>
              {error ? (
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Registrando…' : 'Registrarme'}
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
