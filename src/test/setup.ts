import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

/**
 * Cada test arranca de cero: se desmonta el árbol renderizado y se limpia el
 * localStorage, que es donde `apiClient` guarda el JWT y el perfil del usuario.
 */
afterEach(() => {
  cleanup()
  localStorage.clear()
})
