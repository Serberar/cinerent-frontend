import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Dialog from '../../components/Dialog'
import Icon from '../../components/Icon'
import { useStore } from '../../store/store'
import type { Genre, Movie } from '../../types'
import { euros } from '../../utils/money'
import { getPrice } from '../../utils/price'
import './Movies.css'

const MAX_DAYS = 7

const meta = (movie: Movie) => [movie.year, movie.runtime && `${movie.runtime} min`, movie.director].filter(Boolean)

const MovieCard = ({ movie, onClick }: { movie: Movie; onClick: () => void }) => (
  <button type='button' className='movieCard' onClick={onClick}>
    <div className='movieImageWrapper'>
      <img src={movie.posterUrl} alt={movie.title} className='movieImage' loading='lazy' />
      <div className='movieOverlay'><span><Icon name='info' /> Ver ficha</span></div>
    </div>
    <span className='movieTitle'>{movie.title}</span>
    <span className='movieSub'>
      <span>{[movie.year, movie.genres[0]?.name].filter(Boolean).join(' · ')}</span>
      <span className='moviePrice'>{euros(getPrice(movie))}/día</span>
    </span>
  </button>
)

const GenreRow = ({ genre, movies, openModal }: { genre: Genre; movies: Movie[]; openModal: (movie: Movie) => void }) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const scroll = (dir: 1 | -1) => scrollRef.current?.scrollBy({ left: dir * 640, behavior: 'smooth' })

  return (
    <section className='genreRow' aria-labelledby={`fila-${genre.id}`}>
      <div className='genreRowHead'>
        <h2 className='genreRowTitle' id={`fila-${genre.id}`}>{genre.name}</h2>
        <span className='genreRowCount'>{movies.length} {movies.length === 1 ? 'película' : 'películas'} · desde {euros(genre.price)}/día</span>
        <div className='genreRowArrows'>
          <button aria-label='Anterior' className='scrollArrow' onClick={() => scroll(-1)}><Icon name='left' /></button>
          <button aria-label='Siguiente' className='scrollArrow' onClick={() => scroll(1)}><Icon name='right' /></button>
        </div>
      </div>
      <div className='genreRowScroll' ref={scrollRef}>
        {movies.map(movie => <MovieCard key={movie.id} movie={movie} onClick={() => openModal(movie)} />)}
      </div>
    </section>
  )
}

const Modal = ({ movie, onClose, onRent }: { movie: Movie; onClose: () => void; onRent: (movie: Movie, days: number, pricePerDay: number) => void }) => {
  const [days, setDays] = useState(1)
  const pricePerDay = getPrice(movie)

  return (
    <Dialog label={movie.title} className='modalContent' onClose={onClose}>
      <button className='modalClose' aria-label='Cerrar' onClick={onClose}><Icon name='close' /></button>
      <div className='modalBody'>
        <img src={movie.posterUrl} alt={movie.title} className='modalImage' />
        <div className='modalInfo'>
          <div className='modalGenres'>{movie.genres.map(g => <span key={g.id} className='tag'>{g.name}</span>)}</div>
          <h2>{movie.title}</h2>
          <p className='modalMeta'>{meta(movie).join(' · ')}</p>
          <p className='modalPlot'>{movie.plot}</p>
          {movie.actors && <p className='modalActors'><span>Reparto</span>{movie.actors}</p>}

          <div className='rentSection'>
            <div className='rentRow'>
              <span className='rentLabel' id='dias-alquiler'>Días de alquiler</span>
              <div className='daysControl' role='group' aria-labelledby='dias-alquiler'>
                <button className='daysBtn' aria-label='Un día menos' disabled={days === 1} onClick={() => setDays(d => Math.max(1, d - 1))}><Icon name='minus' /></button>
                <span className='daysValue' aria-live='polite'>{days} {days === 1 ? 'día' : 'días'}</span>
                <button className='daysBtn' aria-label='Un día más' disabled={days === MAX_DAYS} onClick={() => setDays(d => Math.min(MAX_DAYS, d + 1))}><Icon name='plus' /></button>
              </div>
            </div>
            <div className='rentRow'>
              <span className='rentLabel'>{euros(pricePerDay)} por día</span>
              <p className='price'>Total <strong>{euros(days * pricePerDay)}</strong></p>
            </div>
            <button className='rentBtn' onClick={() => onRent(movie, days, pricePerDay)}><Icon name='cart' /> Añadir al carrito</button>
            <p className='rentHint'>Hasta {MAX_DAYS} días. Pagas al confirmar el alquiler.</p>
          </div>
        </div>
      </div>
    </Dialog>
  )
}

const Movies = () => {
  const { movies, genres, featuredMovies, loadError, addToCart } = useStore()
  const [selected, setSelected] = useState<Movie | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [selectedGenreId, setSelectedGenreId] = useState<string | null>(null)
  const [yearFrom, setYearFrom] = useState('')
  const [yearTo, setYearTo] = useState('')
  const [heroIndex, setHeroIndex] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)

  const currentFeatured = featuredMovies[heroIndex % featuredMovies.length]

  useEffect(() => {
    if (featuredMovies.length <= 1 || heroPaused) return
    const t = setInterval(() => setHeroIndex(i => (i + 1) % featuredMovies.length), 6500)
    return () => clearInterval(t)
  }, [featuredMovies.length, heroPaused])

  useEffect(() => {
    if (!added) return
    const t = setTimeout(() => setAdded(null), 5000)
    return () => clearTimeout(t)
  }, [added])

  const years = useMemo(() => [...new Set(movies.map(m => m.year).filter(Boolean))].sort(), [movies])

  const filteredMovies = useMemo(() => movies.filter(movie => {
    const matchesGenre = !selectedGenreId || movie.genres.some(g => g.id === selectedGenreId)
    const matchesSearch = !search || movie.title.toLowerCase().includes(search.toLowerCase())
    const year = Number(movie.year)
    const matchesFrom = !yearFrom || year >= Number(yearFrom)
    const matchesTo = !yearTo || year <= Number(yearTo)
    return matchesGenre && matchesSearch && matchesFrom && matchesTo
  }), [movies, search, selectedGenreId, yearFrom, yearTo])

  const moviesByGenre = useMemo(() => genres
    .map(genre => ({ genre, movies: movies.filter(m => m.genres.some(g => g.id === genre.id)) }))
    .filter(row => row.movies.length > 0), [movies, genres])

  const isFiltering = Boolean(search || selectedGenreId || yearFrom || yearTo)
  const clearAll = () => { setSearch(''); setSelectedGenreId(null); setYearFrom(''); setYearTo('') }

  return (
    <div className='moviesPage'>
      {loadError && <p className='noResults' role='alert'>{loadError}</p>}

      {currentFeatured && !isFiltering && (
        <section className='hero' aria-label='Destacadas' onMouseEnter={() => setHeroPaused(true)} onMouseLeave={() => setHeroPaused(false)}>
          <div className='heroBg' style={{ backgroundImage: `url("${currentFeatured.posterUrl}")` }} />
          <div className='heroGradient' />
          <div className='heroContent'>
            <div className='heroText' key={currentFeatured.id}>
              <span className='heroEyebrow'>En portada{currentFeatured.genres[0] && ` · ${currentFeatured.genres[0].name}`}</span>
              <h1 className='heroTitle'>{currentFeatured.title}</h1>
              {currentFeatured.plot && <p className='heroPlot'>{currentFeatured.plot}</p>}
              <div className='heroMeta'>{meta(currentFeatured).map(item => <span key={item}>{item}</span>)}</div>
              <div className='heroActions'>
                <button className='heroBtn' onClick={() => setSelected(currentFeatured)}>
                  <Icon name='play' /> Ver detalles
                </button>
                <span className='heroPrice'>Desde <strong>{euros(getPrice(currentFeatured))}</strong> al día</span>
              </div>
            </div>
            <img className='heroPoster' src={currentFeatured.posterUrl} alt={currentFeatured.title} />
          </div>

          {featuredMovies.length > 1 && (
            <div className='heroDots'>
              {featuredMovies.map((movie, i) => (
                <button
                  key={movie.id}
                  aria-label={`Destacada ${i + 1}`}
                  aria-current={i === heroIndex % featuredMovies.length}
                  className={`heroDot ${i === heroIndex % featuredMovies.length ? 'heroDotActive' : ''}`}
                  onClick={() => setHeroIndex(i)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <div className='controls'>
        <div className='controlsTop'>
          <div className='searchBar'>
            <Icon name='search' className='searchIcon' />
            <input
              type='search'
              className='searchInput'
              placeholder='Buscar por título'
              aria-label='Buscar película'
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button className='searchClear' aria-label='Borrar búsqueda' onClick={() => setSearch('')}><Icon name='close' /></button>}
          </div>
          <div className='yearFilter'>
            <select aria-label='Desde el año' className='yearPill' value={yearFrom} onChange={e => setYearFrom(e.target.value)}>
              <option value=''>Desde</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <span aria-hidden='true'>–</span>
            <select aria-label='Hasta el año' className='yearPill' value={yearTo} onChange={e => setYearTo(e.target.value)}>
              <option value=''>Hasta</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <div className='genreChips' role='group' aria-label='Géneros'>
          <button className={`chip ${!selectedGenreId ? 'active' : ''}`} aria-pressed={!selectedGenreId} onClick={() => setSelectedGenreId(null)}>Todos</button>
          {genres.map(genre => (
            <button
              key={genre.id}
              className={`chip ${selectedGenreId === genre.id ? 'active' : ''}`}
              aria-pressed={selectedGenreId === genre.id}
              onClick={() => setSelectedGenreId(genre.id)}
            >{genre.name}</button>
          ))}
          {isFiltering && <button className='clearFiltersBtn' onClick={clearAll}>Quitar filtros</button>}
        </div>
      </div>

      {isFiltering
        ? (
          <section className='results' aria-label='Resultados'>
            <p className='resultsCount' role='status'>
              {filteredMovies.length === 0 ? 'No se encontraron películas.' : `${filteredMovies.length} ${filteredMovies.length === 1 ? 'película' : 'películas'}`}
            </p>
            {filteredMovies.length > 0 && (
              <div className='moviesGrid'>
                {filteredMovies.map(movie => <MovieCard key={movie.id} movie={movie} onClick={() => setSelected(movie)} />)}
              </div>
            )}
          </section>
          )
        : (
          <div className='genreRows'>
            {moviesByGenre.map(({ genre, movies }) => <GenreRow key={genre.id} genre={genre} movies={movies} openModal={setSelected} />)}
          </div>
          )}

      {selected && (
        <Modal
          movie={selected}
          onClose={() => setSelected(null)}
          onRent={(movie, days, pricePerDay) => { addToCart(movie, days, pricePerDay); setSelected(null); setAdded(movie.title) }}
        />
      )}

      {added && (
        <div className='toast' role='status'>
          <Icon name='check' />
          <span><strong>{added}</strong> está en tu carrito</span>
          <Link to='/carrito' className='toastLink'>Ver carrito</Link>
          <button className='toastClose' aria-label='Cerrar aviso' onClick={() => setAdded(null)}><Icon name='close' /></button>
        </div>
      )}
    </div>
  )
}

export default Movies
