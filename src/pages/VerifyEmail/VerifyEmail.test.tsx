import { screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { apiError, renderAt } from '../../test/renderAt'

afterEach(() => vi.restoreAllMocks())

it('verifica el token del enlace', async () => {
  const verify = vi.spyOn(api, 'verifyEmail').mockResolvedValue({})
  renderAt('/verify-email?token=abc123')
  expect(screen.getByText('Verificando tu cuenta…')).toBeInTheDocument()
  expect(await screen.findByText('¡Email verificado!')).toBeInTheDocument()
  expect(verify).toHaveBeenCalledWith('abc123')
  expect(screen.getByRole('link', { name: 'Ir al login' })).toHaveAttribute('href', '/login')
})

it('un token caducado lleva de vuelta al registro', async () => {
  vi.spyOn(api, 'verifyEmail').mockRejectedValue(apiError(400, 'Token inválido'))
  renderAt('/verify-email?token=viejo')
  expect(await screen.findByText('Enlace inválido o expirado')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Volver al registro' })).toHaveAttribute('href', '/register')
})

it('sin token no llama a la API', () => {
  const verify = vi.spyOn(api, 'verifyEmail')
  renderAt('/verify-email')
  expect(screen.getByText('Enlace inválido o expirado')).toBeInTheDocument()
  expect(verify).not.toHaveBeenCalled()
})
