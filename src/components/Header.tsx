import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { NAV, SITE } from '../data/site'

/* Menú con la estructura de Tilín: dos columnas grandes, un botón y enlaces pequeños */
const MENU_A = [
  { to: '/catalogo', label: 'Comprar' },
  { to: '/carrito', label: 'Cotizar' },
  { to: '/como-comprar', label: 'Por qué ARIA' },
  { to: '/empresas', label: 'Empresas y flotas' },
]
const MENU_B = [
  { to: '/', label: 'Inicio' },
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/como-comprar', label: 'Cómo funciona' },
  { to: '/nosotros', label: 'Sobre nosotros' },
  { to: '/preguntas', label: 'Preguntas' },
]
import { useCart } from '../state/cart'
import { useAuth } from '../state/auth'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Search } from './Search'

export function Header() {
  const { count } = useCart()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()

  // Cierra el menú al navegar
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }, [open])

  return (
    <>
    <header className="hdr" data-scrolled={scrolled ? '' : undefined} data-open={open ? '' : undefined}>
      <div className="hdr__in">
        <Link to="/" className="hdr__logo" aria-label="ARIA, ir al inicio">
          <Logo />
        </Link>
        <nav className="hdr__nav" aria-label="Principal">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="hdr__link">
              {n.label}
            </NavLink>
          ))}
        </nav>
        <button className="hdr__cart hdr__search" aria-label="Buscar productos" onClick={() => setSearch(true)}>
          <Icon name="search" />
        </button>
        <Link to={user ? '/cuenta' : '/cuenta/entrar'} className="hdr__cart hdr__acc" aria-label={user ? `Mi cuenta, ${user.name}` : 'Iniciar sesión o crear cuenta'}>
          {user ? <span className="hdr__avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</span> : <Icon name="user" />}
        </Link>
        <Link to="/carrito" className="hdr__cart" aria-label={`Carrito, ${count} productos`}>
          <Icon name="cart" />
          <span key={count} className="hdr__count" data-empty={count === 0 ? '' : undefined}>{count}</span>
        </Link>
        <button className="hdr__menu" aria-expanded={open} aria-controls="menu-movil" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen((o) => !o)}>
          <Icon name={open ? 'close' : 'menu'} size={22} />
        </button>
      </div>
    </header>
    {/* Fuera del encabezado: su desenfoque crearía un contexto que encoge el menú */}
      <nav id="menu-movil" className="hdr__sheet tmenu" aria-label="Menú" inert={!open} data-open={open ? '' : undefined}>
        <div className="tmenu__cols">
          <div>
            {MENU_A.map((n) => <NavLink key={n.label} to={n.to} className="tmenu__link">{n.label}</NavLink>)}
          </div>
          <div>
            {MENU_B.map((n) => <NavLink key={n.label} to={n.to} end={n.to === '/'} className="tmenu__link">{n.label}</NavLink>)}
          </div>
        </div>
        <a className="tbtn tbtn--fill tmenu__cta" href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer">Escribir por WhatsApp</a>
        <div className="tmenu__small">
          <NavLink to="/seguimiento">Seguir mi solicitud</NavLink>
          <NavLink to="/carrito">Mi carrito</NavLink>
          <NavLink to="/aliados">Ser aliado</NavLink>
          <NavLink to="/contacto">Contacto</NavLink>
        </div>
      </nav>
      <Search open={search} onClose={() => setSearch(false)} />
    </>
  )
}
