import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge, statusLabel } from '@/components/StatusBadge'

/**
 * F-010 — badges de estado (FED-004).
 *
 * Los cinco estados que exige la consigna deben mostrarse con etiqueta en español;
 * la API los devuelve en mayúsculas y no se muestran crudos al usuario.
 */
describe('StatusBadge', () => {
  it('traduce los cinco estados de actividad a etiquetas en español', () => {
    expect(statusLabel('PROPUESTA')).toBe('Propuesta')
    expect(statusLabel('CONFIRMADA')).toBe('Confirmada')
    expect(statusLabel('REPROGRAMADA')).toBe('Reprogramada')
    expect(statusLabel('CANCELADA')).toBe('Cancelada')
    expect(statusLabel('FINALIZADA')).toBe('Finalizada')
  })

  it('renderiza la etiqueta del estado recibido', () => {
    render(<StatusBadge status="CONFIRMADA" />)
    expect(screen.getByText('Confirmada')).toBeInTheDocument()
  })

  it('no rompe ante un estado desconocido: lo muestra tal cual', () => {
    render(<StatusBadge status="ESTADO_NUEVO" />)
    expect(screen.getByText('ESTADO_NUEVO')).toBeInTheDocument()
  })
})
