// Monta la aplicación en una ruta con la API sustituida por dobles: cada prueba decide qué responde el servidor.
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import Path from '../components/Path'
import { api } from '../services/api'
import { StoreProvider } from '../store/StoreProvider'
import type { Genre, Movie, UserDetails } from '../types'

export const GENRES: Genre[] = [
  { id: 'g1', name: 'Drama', price: 2 },
  { id: 'g2', name: 'Terror', price: 3 },
]

export const movie = (over: Partial<Movie> = {}): Movie => ({
  id: 'm1', title: 'El faro', plot: 'Dos fareros y una tormenta.', year: '2019', posterUrl: 'https://example.com/faro.jpg',
  genres: [GENRES[0]!], director: 'R. Eggers', actors: 'W. Dafoe', runtime: '109', active: true, featured: false, ...over,
})

export const customer = (over: Partial<UserDetails> = {}): UserDetails => ({
  id: 'u1', firstName: 'Ana', lastName: 'Ruiz', dni: '00000000T', phone: '600000000', address: 'Calle 1',
  email: 'ana@example.com', isEmailVerified: true, role: 'USER', cardLast4: '1234', ...over,
})

export const admin = () => customer({ id: 'a1', firstName: 'Eva', lastName: 'Admin', email: 'admin@example.com', role: 'ADMIN' })

/** Error con la forma de los de axios: lo que errorMessage sabe leer */
export const apiError = (status: number, error?: string) => Object.assign(new Error(error ?? 'fallo'), {
  isAxiosError: true, response: { status, data: error ? { error } : {} }, config: { url: '/api/x' },
})

export function renderAt(path: string, { user = null as UserDetails | null, movies = [movie()] } = {}) {
  vi.spyOn(api, 'currentSession').mockImplementation(() => (user ? Promise.resolve(user) : Promise.reject(apiError(401))))
  vi.spyOn(api, 'movies').mockResolvedValue(movies)
  vi.spyOn(api, 'featured').mockResolvedValue(movies.filter((m) => m.featured))
  vi.spyOn(api, 'genres').mockResolvedValue(GENRES)
  return render(
    <StoreProvider>
      <MemoryRouter initialEntries={[path]}><Path /></MemoryRouter>
    </StoreProvider>,
  )
}
