import { Outlet } from 'react-router-dom'
import { Header } from '@/components/layout/Header'

export function AppLayout() {
  return (
    <div className="min-h-screen bg-app-bg text-foreground">
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-6">
        <Outlet />
      </main>
    </div>
  )
}
