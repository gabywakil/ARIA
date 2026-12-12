import { Link } from 'react-router-dom'
import showroom from '../assets/photos/showroom-sentra-2.jpg'
import { Icon, type IconName } from '../components/Icon'
import { PageHead } from '../components/PageHead'
import { CATEGORIES } from '../data/products'
import { BRANDS } from '../data/site'
import { useStore } from '../state/store'
import './pages.css'

const VALUES: { icon: IconName; t: string; d: string }[] = [
  { icon: 'shield', t: 'Confianza', d: 'Marcas originales y un asesor que te acompaña antes y después de la compra.' },
  { icon: 'bolt', t: 'Rapidez', d: 'Cotizas en minutos y te llega tu recibo al correo al instante.' },
  { icon: 'check', t: 'Cumplimiento', d: 'Lo que acordamos es lo que entregamos, en el tiempo que te dijimos.' },
  { icon: 'users', t: 'Cercanía', d: 'Atención directa por WhatsApp y en nuestra sede en Anzoátegui.' },
]

export default function About() {
  const { products } = useStore()
  const stats = [
    { n: `${products.length}+`, l: 'Productos publicados' },
    { n: `${BRANDS.length}`, l: 'Marcas que vendemos' },
    { n: `${CATEGORIES.length}`, l: 'Categorías' },
    { n: '24', l: 'Estados con envío' },
  ]
  return (
    <>
      <PageHead crumb="Nuestra historia" title="Suministros con | propósito en cada entrega." lead="Somos una empresa de suministros enfocada en la venta y la procura. Conectamos a fabricantes y mayoristas con clientes finales: personas, comercios, industrias e instituciones.">
        <div className="phead__tags">
          <span className="phead__tag"><Icon name="pin" size={16} /> Anzoátegui, Venezuela</span>
          <span className="phead__tag"><Icon name="truck" size={16} /> Envíos a todo el país</span>
        </div>
      </PageHead>

      <section className="sec wrap">
        <ul className="tstats">
          {stats.map((s) => <li key={s.l}><strong>{s.n}</strong><span>{s.l}</span></li>)}
        </ul>
      </section>

      <section className="sec wrap">
        <div className="tmv">
          <article className="box"><span className="tico"><Icon name="tag" size={20} /></span><h2>Nuestra misión</h2><p>Llevar a personas y empresas productos confiables de movilidad, energía y ferretería, combinando una procura eficiente con una venta clara y bien acompañada.</p></article>
          <article className="box"><span className="tico"><Icon name="sun" size={20} /></span><h2>Nuestra visión</h2><p>Ser el suministrador de referencia en Venezuela para comprar con confianza: evolución y sostenibilidad, con propósito en cada entrega.</p></article>
        </div>
      </section>

      <section className="sec wrap">
        <div className="sec__head"><h2 className="sec__title" style={{ textAlign: 'center' }}>Los valores que nos mueven.</h2><p className="sec__lead">No solo vendemos productos: acompañamos cada compra.</p></div>
        <ul className="tvalues">
          {VALUES.map((v) => <li key={v.t} className="box"><span className="tico"><Icon name={v.icon} size={20} /></span><h3>{v.t}</h3><p>{v.d}</p></li>)}
        </ul>
      </section>

      <section className="sec wrap">
        <img className="photo-band" src={showroom} alt="Nissan Sentra en la sala de exhibición de ARIA" style={{ borderRadius: 28 }} />
      </section>

      <section className="sec wrap">
        <div className="sec__head"><h2 className="sec__title" style={{ textAlign: 'center' }}>Lo que vendemos.</h2></div>
        <ul className="list-rows">
          {CATEGORIES.map((c) => (
            <li key={c.slug} style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.4fr) auto' }}>
              <h3>{c.name}</h3>
              <p>{c.blurb}</p>
              <Link className="link" to={`/catalogo/${c.slug}`}>{products.filter((p) => p.category === c.name).length} productos</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="sec wrap">
        <div className="cta-band cta-band--dark">
          <div>
            <h2 className="sec__title">¿Quieres ver un producto en persona?</h2>
            <p className="sec__lead">Atendemos con cita previa, de lunes a sábado.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link className="btn" to="/contacto">Agendar una visita</Link>
            <Link className="btn btn--line" to="/catalogo">Ver catálogo</Link>
          </div>
        </div>
      </section>
    </>
  )
}
