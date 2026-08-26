import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function NotificationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Notificaciones</h1>
        <p className="text-muted-foreground">Stub — bandeja en F-014.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Bandeja</CardTitle>
          <CardDescription>Sin avisos (placeholder)</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Acá van a listarse las notificaciones del usuario.
        </CardContent>
      </Card>
    </div>
  )
}
