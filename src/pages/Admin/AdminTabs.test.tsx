import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import type { AdminUser } from '../../types'
import { admin, apiError, customer, movie, renderAt } from '../../test/renderAt'

const luis: AdminUser = {
  id: 'u2', firstName: 'Luis', lastName: 'Vega', email: 'luis@example.com', role: 'USER', createdAt: '2026-01-15T10:00:00Z', suspended: false, suspensionNote: null,
}

beforeEach(() => {
  vi.spyOn(api.admin, 'users').mockResolvedValue([luis])
  vi.spyOn(api.admin, 'movies').mockResolvedValue([movie(), movie({ id: 'm2', title: 'Vacío', active: false, genres: [] })])
  vi.spyOn(api.admin, 'rentals').mockResolvedValue([])
})
afterEach(() => vi.restoreAllMocks())

const openTab = async (name: string) => {
  renderAt('/admin', { user: admin() })
  await userEvent.click(await screen.findByRole('tab', { name }))
}

it('un cliente que entra en /admin vuelve al catálogo', async () => {
  renderAt('/admin', { user: customer() })
  await screen.findByText('El faro')
  expect(screen.queryByRole('heading', { name: 'Panel de administración' })).not.toBeInTheDocument()
})

it('crea una película con sus géneros y convierte los campos vacíos en null', async () => {
  const create = vi.spyOn(api.admin, 'createMovie').mockResolvedValue({ id: 'm3', movieTitle: 'Nueva', desc: 'x' })
  await openTab('Películas')
  const form = screen.getByRole('heading', { name: 'Nueva película' }).closest('form')!
  await userEvent.type(within(form).getByLabelText('Título *'), 'Nueva')
  await userEvent.type(within(form).getByLabelText('Año'), '2024')
  await userEvent.type(within(form).getByLabelText('Descripción *'), 'Una sinopsis')
  await userEvent.click(within(form).getByRole('button', { name: /Seleccionar géneros/ }))
  await userEvent.click(within(form).getByRole('checkbox', { name: 'Terror' }))
  await userEvent.click(within(form).getByRole('checkbox', { name: 'Drama' }))
  await userEvent.click(within(form).getByRole('checkbox', { name: 'Drama' }))
  await userEvent.click(within(form).getByRole('button', { name: 'Crear película' }))
  expect(await within(form).findByRole('status')).toHaveTextContent('Película creada correctamente.')
  expect(create).toHaveBeenCalledWith({
    movieTitle: 'Nueva', desc: 'Una sinopsis', year: 2024, genreIds: ['g2'], posterUrl: null, director: null, actors: null, runtime: null,
  })
  expect(within(form).getByLabelText('Título *')).toHaveValue('')
})

it('el selector de géneros se cierra al pulsar fuera', async () => {
  await openTab('Películas')
  const trigger = screen.getAllByRole('button', { name: /Seleccionar géneros/ })[0]!
  await userEvent.click(trigger)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await userEvent.click(screen.getByRole('heading', { name: 'Panel de administración' }))
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

it('si falla la creación, enseña el motivo', async () => {
  vi.spyOn(api.admin, 'createMovie').mockRejectedValue(apiError(400, 'Falta la descripción'))
  await openTab('Películas')
  const form = screen.getByRole('heading', { name: 'Nueva película' }).closest('form')!
  await userEvent.type(within(form).getByLabelText('Título *'), 'X')
  await userEvent.type(within(form).getByLabelText('Descripción *'), 'Y')
  await userEvent.click(within(form).getByRole('button', { name: 'Crear película' }))
  expect(await within(form).findByRole('alert')).toHaveTextContent('Falta la descripción')
})

it('edita una película, la desactiva y la pone en portada', async () => {
  const update = vi.spyOn(api.admin, 'updateMovie').mockResolvedValue({ id: 'm1', movieTitle: 'El faro (VOS)', desc: 'x' })
  const toggle = vi.spyOn(api.admin, 'toggleMovie').mockResolvedValue({})
  const featured = vi.spyOn(api.admin, 'toggleFeatured').mockResolvedValue({})
  await openTab('Películas')
  expect(await screen.findByText('Inactiva')).toBeInTheDocument()
  await userEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]!)
  const dialog = screen.getByRole('dialog', { name: 'Editar El faro' })
  const title = within(dialog).getByLabelText('Título *')
  expect(title).toHaveValue('El faro')
  await userEvent.type(title, ' (VOS)')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
  expect(await within(dialog).findByRole('status')).toHaveTextContent('Película actualizada correctamente.')
  expect(update).toHaveBeenCalledWith('m1', expect.objectContaining({ movieTitle: 'El faro (VOS)', year: 2019, genreIds: ['g1'], runtime: '109' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Desactivar' }))
  expect(await within(dialog).findByText('Película desactivada.')).toBeInTheDocument()
  expect(toggle).toHaveBeenCalledWith('m1')
  await userEvent.click(within(dialog).getByRole('button', { name: '☆ Poner en portada' }))
  expect(await within(dialog).findByText('En portada.')).toBeInTheDocument()
  expect(featured).toHaveBeenCalledWith('m1')
  await userEvent.click(within(dialog).getByText('Cerrar'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('si no cargan las películas, lo dice', async () => {
  vi.spyOn(api.admin, 'movies').mockRejectedValue(apiError(500))
  await openTab('Películas')
  expect(await screen.findByRole('alert')).toHaveTextContent('Error al cargar las películas.')
})

it('edita los datos de un usuario y el nombre cambia en la lista', async () => {
  vi.spyOn(api.admin, 'user').mockResolvedValue({ firstName: 'Luis', lastName: 'Vega', phone: '600', address: 'Calle 2' })
  const update = vi.spyOn(api.admin, 'updateUser').mockImplementation((_id, profile) => Promise.resolve(profile))
  renderAt('/admin', { user: admin() })
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  const dialog = await screen.findByRole('dialog', { name: 'Editar usuario' })
  const nombre = within(dialog).getByLabelText('Nombre')
  await userEvent.clear(nombre)
  await userEvent.type(nombre, 'Luisa')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }))
  expect(await within(dialog).findByRole('status')).toHaveTextContent('Datos actualizados correctamente.')
  expect(update).toHaveBeenCalledWith('u2', { firstName: 'Luisa', lastName: 'Vega', phone: '600', address: 'Calle 2' })
  expect(screen.getByRole('heading', { name: 'Luisa Vega' })).toBeInTheDocument()
})

it('suspende con un motivo y después reactiva sin pedirlo', async () => {
  vi.spyOn(api.admin, 'user').mockResolvedValue({ firstName: 'Luis', lastName: 'Vega', phone: '', address: '' })
  const suspend = vi.spyOn(api.admin, 'suspend')
    .mockResolvedValueOnce({ id: 'u2', suspended: true, suspensionNote: 'No devolvió la película' })
    .mockResolvedValueOnce({ id: 'u2', suspended: false, suspensionNote: null })
  renderAt('/admin', { user: admin() })
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Suspender cuenta' }))
  const dialog = screen.getByRole('dialog', { name: 'Suspender usuario' })
  await userEvent.type(within(dialog).getByLabelText('Motivo de la suspensión'), 'No devolvió la película')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar suspensión' }))
  expect(await screen.findByText('Nota: No devolvió la película')).toBeInTheDocument()
  expect(screen.getByText('Suspendido')).toBeInTheDocument()
  expect(suspend).toHaveBeenLastCalledWith('u2', 'No devolvió la película')

  await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Reactivar cuenta' }))
  expect(await screen.findByText('Activo')).toBeInTheDocument()
  expect(suspend).toHaveBeenLastCalledWith('u2', '')
})

it('cancelar la suspensión no llama a la API', async () => {
  vi.spyOn(api.admin, 'user').mockResolvedValue({ firstName: 'Luis', lastName: 'Vega', phone: '', address: '' })
  const suspend = vi.spyOn(api.admin, 'suspend')
  renderAt('/admin', { user: admin() })
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Suspender cuenta' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByRole('dialog', { name: 'Suspender usuario' })).not.toBeInTheDocument()
  expect(suspend).not.toHaveBeenCalled()
})

it('si no se puede abrir un usuario, lo dice', async () => {
  vi.spyOn(api.admin, 'user').mockRejectedValue(apiError(404, 'Usuario no encontrado'))
  renderAt('/admin', { user: admin() })
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Usuario no encontrado')
})

it('lista los alquileres activos, con singular y plural', async () => {
  vi.spyOn(api.admin, 'rentals').mockResolvedValue([
    { id: 'r1', movieId: 'm1', userId: 'u2', movieTitle: 'El faro', dias: 1, rentedAt: '2026-03-01T10:00:00Z', returnedAt: null },
    { id: 'r2', movieId: 'm2', userId: 'u3', movieTitle: 'Vacío', dias: 3, rentedAt: '2026-03-02T10:00:00Z', returnedAt: null },
  ])
  await openTab('Alquileres activos')
  expect(await screen.findByText(/^1 día · /)).toBeInTheDocument()
  expect(screen.getByText(/^3 días · /)).toBeInTheDocument()
  expect(screen.getByText('Usuario: u3')).toBeInTheDocument()
})

it('sin alquileres activos lo dice', async () => {
  await openTab('Alquileres activos')
  expect(await screen.findByText('No hay alquileres activos en este momento.')).toBeInTheDocument()
})

it('si fallan los alquileres o los usuarios, lo dice', async () => {
  vi.spyOn(api.admin, 'users').mockRejectedValue(apiError(500))
  vi.spyOn(api.admin, 'rentals').mockRejectedValue(apiError(500))
  renderAt('/admin', { user: admin() })
  expect(await screen.findByRole('alert')).toHaveTextContent('Error al cargar los usuarios.')
  await userEvent.click(screen.getByRole('tab', { name: 'Alquileres activos' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Error al cargar los alquileres.')
})
