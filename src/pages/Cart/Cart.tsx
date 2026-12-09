import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon'
import Message, { failed, ok, type Notice } from '../../components/Message'
import { errorMessage } from '../../services/http'
import { useStore } from '../../store/store'
import { euros } from '../../utils/money'
import './Cart.css'

const Cart = () => {
  const { items, user, removeFromCart, confirmRental } = useStore()
  const navigate = useNavigate()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [loading, setLoading] = useState(false)
  const total = items.reduce((acc, item) => acc + item.total, 0)

  const handleConfirm = async () => {
    if (!user) {
      void navigate('/login')
      return
    }
    setLoading(true)
    setNotice(null)
    try {
      await confirmRental()
      setNotice(ok('¡Alquiler confirmado! Puedes ver tu historial en el área personal.'))
    } catch (err) {
      setNotice(failed(errorMessage(err, 'Error al confirmar el alquiler.')))
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className='cart'>
        <h1 className='pageTitle'>Tu carrito</h1>
        <div className='cartEmptyState'>
          {notice
            ? (
              <>
                <span className={`cartEmptyIcon ${notice.type}`}><Icon name={notice.type === 'success' ? 'check' : 'info'} size={28} /></span>
                <Message notice={notice} className='cartMessage' />
                <Link to={notice.type === 'success' ? '/cliente' : '/'} className='btnSecondary'>
                  {notice.type === 'success' ? 'Ver mis alquileres' : 'Volver al catálogo'}
                </Link>
              </>
              )
            : (
              <>
                <span className='cartEmptyIcon'><Icon name='cart' size={28} /></span>
                <p className='cartEmpty'>Tu carrito está vacío.</p>
                <p className='cartEmptyHint'>Elige una película del catálogo y decide cuántos días la quieres.</p>
                <Link to='/' className='btnPrimary'>Ver catálogo</Link>
              </>
              )}
        </div>
      </div>
    )
  }

  return (
    <div className='cart'>
      <h1 className='pageTitle'>Tu carrito <span className='pageCount'>{items.length} {items.length === 1 ? 'película' : 'películas'}</span></h1>
      <div className='cartLayout'>
        <ul className='cartList'>
          {items.map((item) => (
            <li key={item.id} className='cartRow'>
              <img src={item.posterUrl} alt={item.title} className='cartImage' />
              <div className='cartInfo'>
                <span className='cartItemName'>{item.title}</span>
                <span className='cartItemDays'>{item.days} {item.days === 1 ? 'día' : 'días'} · {euros(item.pricePerDay)}/día</span>
                <button className='removeBtn' onClick={() => removeFromCart(item.id)}><Icon name='trash' size={15} /> Eliminar</button>
              </div>
              <span className='cartItemTotal'>{euros(item.total)}</span>
            </li>
          ))}
        </ul>

        <aside className='cartSummary' aria-label='Resumen'>
          <h2>Resumen</h2>
          <dl>
            <div><dt>Películas</dt><dd>{items.length}</dd></div>
            <div><dt>Días en total</dt><dd>{items.reduce((acc, item) => acc + item.days, 0)}</dd></div>
            <div className='cartTotal'><dt>Total</dt><dd>{euros(total)}</dd></div>
          </dl>

          {!user && (
            <p className='cartLoginNotice'>
              <Icon name='user' /> <span><Link to='/login'>Inicia sesión</Link> para confirmar el alquiler.</span>
            </p>
          )}

          <Message notice={notice} className='cartMessage' />

          <button className='checkoutBtn' onClick={() => void handleConfirm()} disabled={loading}>
            {loading ? 'Procesando…' : 'Confirmar alquiler'}
          </button>
          <p className='cartSecure'><Icon name='lock' size={14} /> Se cobra a la tarjeta guardada en tu cuenta.</p>
        </aside>
      </div>
    </div>
  )
}

export default Cart
