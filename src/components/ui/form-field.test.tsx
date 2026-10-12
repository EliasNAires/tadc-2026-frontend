import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FormField } from './form-field'
import { Input } from './input'
import { PasswordInput } from './password-input'

describe('FormField', () => {
  it('asocia el label con el control hijo', () => {
    render(
      <FormField label="Título" htmlFor="title">
        <Input id="title" />
      </FormField>,
    )

    expect(screen.getByLabelText('Título')).toHaveAttribute('id', 'title')
  })

  it('renderiza el hint con id derivado y lo vincula vía aria-describedby', () => {
    render(
      <FormField label="Email" htmlFor="email" hint="Usá tu email">
        <Input id="email" aria-describedby="email-hint" />
      </FormField>,
    )

    const hint = screen.getByText('Usá tu email')
    expect(hint).toHaveAttribute('id', 'email-hint')
    expect(hint).toHaveClass('text-muted-foreground')
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Usá tu email')
  })

  it('pinta el hint como error cuando invalid', () => {
    render(
      <FormField label="Email" htmlFor="email" hint="Email inválido" invalid>
        <Input id="email" />
      </FormField>,
    )

    expect(screen.getByText('Email inválido')).toHaveClass('text-destructive')
  })

  it('muestra el error en lugar del hint, como alerta con id derivado', () => {
    render(
      <FormField label="Título" htmlFor="title" hint="Ayuda" error="Obligatorio">
        <Input id="title" aria-describedby="title-error" />
      </FormField>,
    )

    const error = screen.getByRole('alert')
    expect(error).toHaveTextContent('Obligatorio')
    expect(error).toHaveAttribute('id', 'title-error')
    expect(screen.queryByText('Ayuda')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Título')).toHaveAccessibleDescription('Obligatorio')
  })

  it('no renderiza hint si no se pasa', () => {
    const { container } = render(
      <FormField label="Título" htmlFor="title">
        <Input id="title" />
      </FormField>,
    )

    expect(container.querySelector('p')).toBeNull()
  })
})

describe('PasswordInput', () => {
  it('alterna entre ocultar y mostrar la contraseña', async () => {
    const user = userEvent.setup()
    render(
      <FormField label="Contraseña" htmlFor="password">
        <PasswordInput id="password" />
      </FormField>,
    )

    const input = screen.getByLabelText('Contraseña')
    expect(input).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(input).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(input).toHaveAttribute('type', 'password')
  })

  it('reenvía el ref como prop al input interno', () => {
    const ref = createRef<HTMLInputElement>()
    render(<PasswordInput id="password" ref={ref} />)

    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current?.id).toBe('password')
  })
})
