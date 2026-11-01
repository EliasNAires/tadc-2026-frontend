import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { useNotification } from '@/context/NotificationContext'
import { cn } from '@/lib/utils'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'text-sm font-medium transition-colors hover:text-primary',
    isActive ? 'text-primary' : 'text-muted-foreground',
  )

export function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const { unreadCount } = useNotification()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  function handleLogout() {
    logout()
    setMenuOpen(false)
    navigate('/login')
  }

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current?.contains(event.target as Node)) {
        return
      }
      setMenuOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  const username = user?.username ?? 'usuario'

  return (
    <header className="sticky top-0 z-20 h-[var(--header-h)] border-b border-border bg-background">
      <div className="mx-auto grid h-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5">
        {/* Sin sesión el logo lleva al login: /me/activities exige JWT */}
        <Link to={isAuthenticated ? '/me/activities' : '/login'} className="justify-self-start">
          <img src="/logo-navbar.png" alt="PlanCast" className="h-9 w-auto" />
        </Link>

        {/* Todas las secciones del menú exigen sesión (ver RequireAuth en App.tsx):
            mostrarlas a un invitado solo lo llevaría a un rebote al login. */}
        <nav className="flex items-center justify-center gap-4 sm:gap-6" aria-label="Principal">
          {isAuthenticated ? (
            <>
              <NavLink to="/me/activities" className={navLinkClass}>
                Mis Actividades
              </NavLink>
              <NavLink to="/" end className={navLinkClass}>
                Explorar
              </NavLink>
              <NavLink
                to="/me/notifications"
                className={(args) => cn(navLinkClass(args), 'inline-flex items-center gap-1.5')}
              >
                <span>Notificaciones</span>
                {unreadCount > 0 ? (
                  <span
                    className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-full bg-brand-blue px-1 text-[10px] font-bold leading-none text-white shadow-xs"
                    aria-label={`${unreadCount} sin leer`}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                ) : null}
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              ) : null}
            </>
          ) : null}
        </nav>

        <div className="relative flex items-center justify-self-end gap-2">
          {isAuthenticated ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                id="user-menu-open"
                className={cn(
                  'rounded-full border border-border bg-background px-3 py-[0.35rem] text-sm font-semibold text-brand-navy',
                  'hover:border-primary hover:text-primary',
                  menuOpen && 'border-primary text-primary',
                )}
                aria-haspopup="true"
                aria-controls="user-menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                {username}
              </button>
              {menuOpen ? (
                <div
                  id="user-menu"
                  className="absolute top-[calc(100%+0.5rem)] right-0 z-40 min-w-[11.5rem] rounded-lg border border-border bg-background py-[0.35rem] shadow-[0_8px_24px_rgb(0_24_64_/_0.14)]"
                  role="menu"
                >
                  <span
                    className="absolute -top-[6px] right-[1.1rem] h-2.5 w-2.5 rotate-45 border-t border-l border-border bg-background"
                    aria-hidden="true"
                  />
                  <p className="border-b border-border px-[0.85rem] pt-[0.45rem] pb-[0.55rem] text-[0.8rem] font-semibold text-muted-foreground">
                    {username}
                  </p>
                  <Link
                    to="/settings"
                    className="mt-1 flex w-full items-center justify-between gap-3 px-[0.85rem] py-[0.55rem] text-sm font-medium text-brand-navy hover:bg-muted hover:text-primary"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span>Ajustes</span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4 shrink-0 stroke-current"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </Link>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-[0.85rem] py-[0.55rem] text-sm font-medium text-brand-navy hover:bg-muted hover:text-primary"
                    role="menuitem"
                    onClick={handleLogout}
                  >
                    <span>Cerrar sesión</span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4 shrink-0 stroke-current"
                      aria-hidden="true"
                    >
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Ingresar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
