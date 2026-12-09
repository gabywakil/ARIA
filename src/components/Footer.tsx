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
          <p>Evolución y sostenibilidad. Propósito en cada entrega. Motos, vehículos, energía y ferretería desde Lechería, Anzoátegui, con envíos a todo el país.</p>
          <div className="ftr__social">
            <a href={SITE.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon name="instagram" size={18} /></a>
            <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Icon name="chat" size={18} /></a>
            <a href={`mailto:${SITE.email}`} aria-label="Correo"><Icon name="mail" size={18} /></a>
          </div>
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
        {['Factura al correo', 'Sin pagos en la web', 'Pago en dólares o bolívares', 'Envíos a todo el país'].map((m) => <span key={m} className="ftr__chip">{m}</span>)}
      </div>
      <div className="wrap ftr__legal">
        <span>© {year} ARIA Inventory & Mobility. RIF J-50760347-4.</span>
        <span><Link to="/admin" className="link-quiet">Administración</Link> · Diseño y desarrollo: GW Studios</span>
      </div>
    </footer>
  )
}
