import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { useNotification } from '@/context/NotificationContext'
import { Button } from '@/components/ui/button'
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

  function handleLogout() {
    logout()
    setMenuOpen(false)
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 h-[var(--header-h)] border-b border-border bg-background">
      <div className="mx-auto grid h-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5">
        <Link to="/me/activities" className="justify-self-start">
          <img src="/logo-navbar.png" alt="PlanCast" className="h-9 w-auto" />
        </Link>

        <nav className="flex items-center justify-center gap-4 sm:gap-6" aria-label="Principal">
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
            {isAuthenticated && unreadCount > 0 ? (
              <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-full bg-brand-blue px-1 text-[10px] font-bold text-white leading-none shadow-xs">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : null}
          </NavLink>
          {isAdmin ? (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          ) : null}
        </nav>

        <div className="relative flex items-center justify-self-end gap-2">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                className="text-sm font-semibold text-brand-navy hover:text-primary"
                aria-haspopup="true"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
              >
                {user?.username ?? 'usuario'}
              </button>
              {menuOpen ? (
                <div
                  className="absolute right-0 top-full z-30 mt-2 min-w-44 rounded-lg border border-border bg-card p-2 shadow-md"
                  role="menu"
                >
                  <p className="px-2 py-1 text-xs text-muted-foreground">{user?.username}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start"
                    role="menuitem"
                    onClick={handleLogout}
                  >
                    Cerrar sesión
                  </Button>
                </div>
              ) : null}
            </>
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
