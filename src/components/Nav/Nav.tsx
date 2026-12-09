import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useStore } from '../../store/store'
import Icon from '../Icon'
import './Nav.css'

const linkClass = (extra = '') => ({ isActive }: { isActive: boolean }) => `navLink ${extra} ${isActive ? 'active' : ''}`

const Nav = () => {
  const { user, items, logout } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const close = () => setMenuOpen(false)

  const totalItems = items.length
  const isAdmin = user?.role === 'ADMIN'

  const handleLogout = () => {
    logout().catch(() => {}) // sin red: la sesión ya está cerrada en esta pantalla
    close()
    void navigate('/')
  }

  return (
    <header className='navBar'>
      <nav className='nav' aria-label='Principal'>
        <Link to='/' className='navLogo' onClick={close}>
          <span className='navLogoMark'><Icon name='film' size={18} /></span>
          <span className='navLogoText'>Cine<span>Rent</span></span>
        </Link>

        <button className='hamburger' onClick={() => setMenuOpen(!menuOpen)} aria-label='Menú' aria-expanded={menuOpen}>
          <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
        </button>

        <ul className={`navLinks ${menuOpen ? 'open' : ''}`}>
          {!isAdmin && <li><NavLink to='/' end className={linkClass()} onClick={close}>Catálogo</NavLink></li>}
          {!isAdmin && (
            <li>
              <NavLink to='/carrito' className={linkClass('cartLink')} onClick={close}>
                <Icon name='cart' />
                Carrito
                {totalItems > 0 && <span className='badge'>{totalItems}</span>}
              </NavLink>
            </li>
          )}

          {user
            ? (
              <>
                {isAdmin && <li><NavLink to='/admin' className={linkClass()} onClick={close}>Administración</NavLink></li>}
                <li>
                  <NavLink to='/cliente' className={linkClass('navUser')} onClick={close}>
                    <span className='navAvatar' aria-hidden='true'>{user.firstName[0]}</span>
                    {user.firstName}
                  </NavLink>
                </li>
                <li><button className='navLogoutBtn' onClick={handleLogout}>Cerrar sesión</button></li>
              </>
              )
            : (
              <>
                <li><Link to='/register' className='navRegisterLink' onClick={close}>Crear cuenta</Link></li>
                <li><Link to='/login' className='navLoginLink' onClick={close}>Iniciar sesión</Link></li>
              </>
              )}
        </ul>
      </nav>
    </header>
  )
}

export default Nav
