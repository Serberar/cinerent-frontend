import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isSessionExpired } from '../utils/session'
import { errorMessage, errorStatus, http, whenSessionExpires } from './http'

const axiosError = (status: number, url: string, data: unknown = {}) => {
  const config = { url, headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  return new AxiosError('fallo', String(status), config, null, { status, data, statusText: '', headers: {}, config })
}

describe('errorMessage y errorStatus', () => {
  it('usan el error que manda la API', () => {
    const error = axiosError(409, '/api/user/register', { error: 'Ese email ya existe' })
    expect(errorMessage(error, 'genérico')).toBe('Ese email ya existe')
    expect(errorStatus(error)).toBe(409)
  })

  it('caen en el mensaje genérico si no hay explicación', () => {
    expect(errorMessage(axiosError(500, '/api/x'), 'genérico')).toBe('genérico')
    expect(errorMessage(axiosError(500, '/api/x', { error: '' }), 'genérico')).toBe('genérico')
    expect(errorMessage(new Error('red'), 'genérico')).toBe('genérico')
    expect(errorStatus('cualquier cosa')).toBeUndefined()
  })
})

describe('sesión caducada', () => {
  it('un 401 en una ruta normal es una sesión caducada', () => {
    expect(isSessionExpired(axiosError(401, '/api/product/history'))).toBe(true)
  })

  it('no lo es un 401 al entrar, al cambiar la contraseña o al comprobar la sesión inicial', () => {
    for (const url of ['/api/user/login', '/api/user/me/password', '/api/user/me?inicio']) expect(isSessionExpired(axiosError(401, url))).toBe(false)
  })

  it('no lo es otro código ni un error que no venga de axios', () => {
    expect(isSessionExpired(axiosError(403, '/api/product/history'))).toBe(false)
    expect(isSessionExpired(new Error('401'))).toBe(false)
  })
})

describe('cliente http', () => {
  const original = http.defaults.adapter
  afterEach(() => { http.defaults.adapter = original })

  const failWith = (status: number): AxiosAdapter => (config) => Promise.reject(
    new AxiosError('fallo', String(status), config, null, { status, data: {}, statusText: '', headers: {}, config }),
  )

  it('manda la cookie de sesión en cada petición', () => {
    expect(http.defaults.withCredentials).toBe(true)
  })

  it('avisa cuando la sesión caduca y deja pasar el error', async () => {
    const expired = vi.fn()
    whenSessionExpires(expired)
    http.defaults.adapter = failWith(401)
    await expect(http.get('/api/product/history')).rejects.toBeInstanceOf(AxiosError)
    expect(expired).toHaveBeenCalledTimes(1)
  })

  it('no avisa por una contraseña mal escrita', async () => {
    const expired = vi.fn()
    whenSessionExpires(expired)
    http.defaults.adapter = failWith(401)
    await expect(http.post('/api/user/login')).rejects.toBeInstanceOf(AxiosError)
    expect(expired).not.toHaveBeenCalled()
  })
})
