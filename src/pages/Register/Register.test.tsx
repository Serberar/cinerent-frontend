import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { apiError, renderAt } from '../../test/renderAt'

afterEach(() => vi.restoreAllMocks())

const PERSONAL = {
  Nombre: 'Ana', Apellido: 'Ruiz', DNI: '00000000T', Teléfono: '600000000', Dirección: 'Calle 1', Email: 'ana@example.com',
}

async function fillStep1(password = 'clave-segura', confirm = password) {
  for (const [label, value] of Object.entries(PERSONAL)) await userEvent.type(screen.getByLabelText(label), value)
  await userEvent.type(screen.getByLabelText('Contraseña'), password)
  await userEvent.type(screen.getByLabelText('Confirmar contraseña'), confirm)
  await userEvent.click(screen.getByRole('button', { name: 'Siguiente →' }))
}

async function fillCard() {
  await userEvent.type(screen.getByLabelText('Número de tarjeta'), '4111-1111 1111 1111 9999')
  await userEvent.type(screen.getByLabelText('Nombre del titular'), 'ANA RUIZ')
  await userEvent.type(screen.getByLabelText('Fecha de vencimiento'), '1229')
  await userEvent.type(screen.getByLabelText('CVV'), '12a34')
}

it('no pasa al paso 2 si las contraseñas no coinciden', async () => {
  renderAt('/register')
  await fillStep1('clave-segura', 'otra-clave')
  expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument()
  expect(screen.queryByLabelText('Número de tarjeta')).not.toBeInTheDocument()
})

it('formatea la tarjeta mientras se escribe y solo envía los dígitos', async () => {
  const register = vi.spyOn(api, 'register').mockResolvedValue({})
  renderAt('/register')
  await fillStep1()
  await fillCard()
  expect(screen.getByLabelText('Número de tarjeta')).toHaveValue('4111 1111 1111 1111')
  expect(screen.getByLabelText('Fecha de vencimiento')).toHaveValue('12/29')
  expect(screen.getByLabelText('CVV')).toHaveValue('123')
  await userEvent.click(screen.getByRole('button', { name: 'Completar registro' }))
  expect(await screen.findByText('¡Cuenta creada!')).toBeInTheDocument()
  expect(register).toHaveBeenCalledWith({ ...{
    firstName: 'Ana', lastName: 'Ruiz', dni: '00000000T', phone: '600000000', address: 'Calle 1', email: 'ana@example.com',
  }, password: 'clave-segura', cardNumber: '4111111111111111' })
  expect(screen.getByText('ana@example.com')).toBeInTheDocument()
})

it('enseña el error del servidor y deja volver atrás sin perder los datos', async () => {
  vi.spyOn(api, 'register').mockRejectedValue(apiError(409, 'Ese email ya está registrado'))
  renderAt('/register')
  await fillStep1()
  await fillCard()
  await userEvent.click(screen.getByRole('button', { name: 'Completar registro' }))
  expect(await screen.findByText('Ese email ya está registrado')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: '← Atrás' }))
  expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com')
})

it('con un error desconocido usa un mensaje genérico', async () => {
  vi.spyOn(api, 'register').mockRejectedValue(new Error('red caída'))
  renderAt('/register')
  await fillStep1()
  await fillCard()
  await userEvent.click(screen.getByRole('button', { name: 'Completar registro' }))
  expect(await screen.findByText('Error en el registro. Inténtalo de nuevo.')).toBeInTheDocument()
})
