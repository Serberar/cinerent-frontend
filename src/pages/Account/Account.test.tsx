import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { admin, apiError, customer, renderAt } from '../../test/renderAt'

beforeEach(() => {
  vi.spyOn(api, 'me').mockResolvedValue(customer())
  vi.spyOn(api, 'rentals').mockResolvedValue([])
})
afterEach(() => vi.restoreAllMocks())

const section = async (title: string) => (await screen.findByRole('heading', { name: title })).parentElement!

it('sin sesión manda al login', async () => {
  renderAt('/cliente')
  expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument()
})

it('edita un dato personal y lo guarda', async () => {
  const save = vi.spyOn(api, 'saveProfile').mockImplementation((profile) => Promise.resolve(profile))
  renderAt('/cliente', { user: customer() })
  const datos = await section('Datos personales')
  await userEvent.click(within(within(datos).getByText('Teléfono:').parentElement!).getByRole('button', { name: 'Editar' }))
  const input = within(datos).getByLabelText('Teléfono:')
  await userEvent.clear(input)
  await userEvent.type(input, '611111111')
  await userEvent.click(within(datos).getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Datos guardados correctamente.')
  expect(save).toHaveBeenCalledWith({ firstName: 'Ana', lastName: 'Ruiz', phone: '611111111', address: 'Calle 1' })
  expect(within(datos).getByText('611111111')).toBeInTheDocument()
})

it('cancelar una edición descarta el borrador', async () => {
  renderAt('/cliente', { user: customer() })
  const fila = (await screen.findByText('Dirección:')).parentElement!
  await userEvent.click(within(fila).getByRole('button', { name: 'Editar' }))
  await userEvent.type(within(fila).getByLabelText('Dirección:'), ' bis')
  await userEvent.click(within(fila).getByRole('button', { name: 'Cancelar' }))
  expect(within(fila).getByText('Calle 1')).toBeInTheDocument()
})

it('si el servidor rechaza el perfil, lo dice', async () => {
  vi.spyOn(api, 'saveProfile').mockRejectedValue(apiError(400, 'Teléfono no válido'))
  renderAt('/cliente', { user: customer() })
  const fila = (await screen.findByText('Teléfono:')).parentElement!
  await userEvent.click(within(fila).getByRole('button', { name: 'Editar' }))
  await userEvent.click(within(fila).getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Teléfono no válido')
})

it('la tarjeta necesita 16 dígitos y solo se muestran los 4 últimos', async () => {
  const saveCard = vi.spyOn(api, 'saveCard').mockResolvedValue({})
  renderAt('/cliente', { user: customer() })
  await userEvent.click(await screen.findByRole('button', { name: 'Actualizar tarjeta' }))
  const tarjeta = screen.getByLabelText('Número de tarjeta')
  await userEvent.type(tarjeta, '4111 1111')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar tarjeta' }))
  expect(screen.getByRole('alert')).toHaveTextContent('16 dígitos')
  expect(saveCard).not.toHaveBeenCalled()
  await userEvent.type(tarjeta, '11114242')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar tarjeta' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Tarjeta actualizada correctamente.')
  expect(saveCard).toHaveBeenCalledWith('4111111111114242')
  expect(screen.getByText('**** **** **** 4242')).toBeInTheDocument()
})

it('cambiar la contraseña comprueba que coincidan y la longitud antes de llamar a la API', async () => {
  const change = vi.spyOn(api, 'changePassword').mockResolvedValue({})
  renderAt('/cliente', { user: customer() })
  await userEvent.click(await screen.findByRole('button', { name: 'Cambiar contraseña' }))
  const fill = async (current: string, next: string, confirm: string) => {
    for (const [label, value] of [['Contraseña actual', current], ['Nueva contraseña', next], ['Confirmar nueva contraseña', confirm]] as const) {
      const input = screen.getByLabelText(label)
      await userEvent.clear(input)
      await userEvent.type(input, value)
    }
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
  }
  await fill('vieja', 'nueva-clave', 'otra-clave')
  expect(screen.getByRole('alert')).toHaveTextContent('Las contraseñas no coinciden.')
  await fill('vieja', 'corta', 'corta')
  expect(screen.getByRole('alert')).toHaveTextContent('al menos 8 caracteres')
  expect(change).not.toHaveBeenCalled()
  await fill('vieja', 'nueva-clave', 'nueva-clave')
  expect(await screen.findByRole('status')).toHaveTextContent('Contraseña actualizada correctamente.')
  expect(change).toHaveBeenCalledWith('vieja', 'nueva-clave')
})

it('una contraseña actual incorrecta muestra el error del servidor', async () => {
  vi.spyOn(api, 'changePassword').mockRejectedValue(apiError(401, 'La contraseña actual no es correcta'))
  renderAt('/cliente', { user: customer() })
  await userEvent.click(await screen.findByRole('button', { name: 'Cambiar contraseña' }))
  await userEvent.type(screen.getByLabelText('Contraseña actual'), 'mala')
  await userEvent.type(screen.getByLabelText('Nueva contraseña'), 'nueva-clave')
  await userEvent.type(screen.getByLabelText('Confirmar nueva contraseña'), 'nueva-clave')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña actual no es correcta')
})

it('un administrador solo ve la contraseña en su cuenta', async () => {
  renderAt('/cliente', { user: admin() })
  expect(await screen.findByRole('heading', { name: 'Contraseña' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Datos personales' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Datos bancarios' })).not.toBeInTheDocument()
})

it('cerrar sesión vuelve al catálogo', async () => {
  const logout = vi.spyOn(api, 'logout').mockResolvedValue({})
  renderAt('/cliente', { user: customer() })
  await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))
  expect(logout).toHaveBeenCalled()
  expect(screen.queryByRole('heading', { name: 'Mi cuenta' })).not.toBeInTheDocument()
})
