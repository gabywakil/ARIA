import { Link } from 'react-router-dom'
import { CATEGORIES } from '../data/products'
import { useStore } from '../state/store'
import { Icon } from './Icon'
import { Logo } from './Logo'

const year = new Date().getFullYear()

export function Footer() {
  const { site: SITE } = useStore()
  return (
    <footer className="ftr">
      <div className="wrap ftr__grid">
        <div className="ftr__brand">
          <Logo size="lg" />
          <p>Motos, vehículos, energía y ferretería con garantía real, en Anzoátegui y Distrito Capital, con envíos a todo el país.</p>
          <a className="ftr__ig" href={SITE.instagram} target="_blank" rel="noreferrer">
            <Icon name="instagram" size={18} /> @ariainventory
          </a>
        </div>
        <div>
          <h2 className="ftr__h">Catálogo</h2>
          {CATEGORIES.map((c) => (
            <Link key={c.slug} to={`/catalogo/${c.slug}`}>{c.name}</Link>
          ))}
        </div>
        <div>
          <h2 className="ftr__h">ARIA</h2>
          <Link to="/nosotros">Quiénes somos</Link>
          <Link to="/servicios">Servicios</Link>
          <Link to="/energia">Alquiler de plantas</Link>
          <Link to="/empresas">Empresas y flotas</Link>
          <Link to="/aliados">Ser aliado</Link>
          <Link to="/noticias">Noticias</Link>
        </div>
        <div>
          <h2 className="ftr__h">Ayuda</h2>
          <Link to="/como-comprar">Cómo comprar</Link>
          <Link to="/seguimiento">Seguir mi pedido</Link>
          <Link to="/preguntas">Preguntas frecuentes</Link>
          <Link to="/legal/envios">Envíos y garantía</Link>
          <Link to="/legal/terminos">Términos de compra</Link>
          <Link to="/legal/privacidad">Privacidad</Link>
        </div>
        <div>
          <h2 className="ftr__h">Contacto</h2>
          <p>{SITE.city}</p>
          <a href={`tel:${SITE.phone.replace(/\s/g, '')}`}>{SITE.phone}</a>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <Link to="/contacto">Agendar una cita</Link>
          <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>
        </div>
      </div>
      <div className="wrap ftr__pay">
        <span className="muted">Formas de pago</span>
        {['Zelle', 'Pago móvil', 'Transferencia', 'Efectivo'].map((m) => <span key={m} className="ftr__chip">{m}</span>)}
        <span className="muted" style={{ marginLeft: 'auto' }}>Envíos a todo el país</span>
      </div>
      <div className="wrap ftr__legal">
        <span>© {year} ARIA Inventory & Mobility. Precios en dólares, IVA 16 % aparte.</span>
        <span><Link to="/admin" className="link-quiet">Administración</Link> · Diseño y desarrollo: GW Studios</span>
      </div>
    </footer>
  )
}
