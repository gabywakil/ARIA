import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { imageSrc } from '../data/products'
import { useStore } from '../state/store'
import './home.css'
import './home-t.css'

/*
  Inicio con la estructura de Tilín (pedido del cliente):
  portada con foto → franja "Encuentra" → productos (mosaico + accesos) → ¿Qué es ARIA? →
  cómo funciona en 5 pasos → comparación → confianza → aliados.
*/

const FIND = ['Motos', 'Scooters eléctricos', 'Cuatrimotos', 'UTV', 'Camionetas', 'SUV', 'Ambulancias', 'Plantas eléctricas', 'Paneles solares', 'Inversores', 'Herramientas', 'Repuestos', 'Filtros', 'Botas y bragas', 'Pinturas', 'Cerrajería']

export default function Home() {
  return (
    <>
      <Hero />
      <Strip />
      <Products />
      <WhatIs />
      <How />
      <Difference />
      <Trust />
      <Join />
    </>
  )
}

/* ---------------- 1. Portada ---------------- */

function Hero() {
  return (
    <section className="th">
      <img className="th__bg" src={imageSrc('gac')} alt="GAC GS3 Emzoom" fetchPriority="high" />
      <div className="wrap th__in">
        <p className="th__eyebrow">Evolución y sostenibilidad · Propósito en cada entrega</p>
        <h1 className="th__title">
          Procura y suministros
          <span>a tu alcance.</span>
        </h1>
        <p className="th__lead">
          Atendemos requerimientos personales, corporativos e industriales. Selecciona tus productos en la web, recibe tu orden por
          correo y coordina el pago y la entrega con atención personalizada.
        </p>
        <div className="th__cta">
          <Link to="/catalogo" className="tbtn tbtn--fill">Hacer una solicitud</Link>
          <Link to="/como-comprar" className="tbtn tbtn--line">Cómo funciona</Link>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 2. Franja "Encuentra" ---------------- */

function Strip() {
  const row = [...FIND, ...FIND]
  return (
    <div className="tstrip" aria-label="Lo que encuentras en ARIA">
      <span className="tstrip__label">Encuentra</span>
      <div className="tstrip__track">
        <div className="tstrip__row">
          {row.map((t, i) => (
            <span key={i} aria-hidden={i >= FIND.length || undefined}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- 3. Nuestros productos ---------------- */

const TILES: { slug: string; name: string; image: string; cls: string; scene?: boolean }[] = [
  { slug: 'vehiculos', name: 'Vehículos', image: 'terralord', cls: 'tt--tall', scene: true },
  { slug: 'cuatrimotos', name: 'Cuatrimotos y UTV', image: 'vento-reptile', cls: 'tt--wide', scene: true },
  { slug: 'motos', name: 'Motos', image: 'vento-dakar', cls: '', scene: true },
  { slug: 'plantas', name: 'Plantas eléctricas', image: 'gd-1000', cls: '', scene: true },
]
const PILLS: { to: string; name: string; icon: IconName }[] = [
  { to: '/catalogo/motos', name: 'Scooters eléctricos', icon: 'bolt' },
  { to: '/catalogo/energia-solar', name: 'Energía solar', icon: 'sun' },
  { to: '/catalogo/ferreteria', name: 'Ferretería', icon: 'wrench' },
  { to: '/catalogo/repuestos', name: 'Repuestos', icon: 'truck' },
  { to: '/catalogo/ferreteria?q=seguridad', name: 'Seguridad industrial', icon: 'shield' },
  { to: '/energia', name: 'Alquiler de plantas', icon: 'clock' },
]

function Products() {
  return (
    <section className="tsec wrap">
      <header className="tsec__head">
        <h2 className="tsec__title">Nuestros productos</h2>
        <p className="tsec__lead">Marcas originales en cada categoría, y cada vez más productos.</p>
      </header>
      <div className="tgrid">
        {TILES.map((t) => (
          <Link key={t.name} to={`/catalogo/${t.slug}`} className={`tt ${t.cls} ${t.scene ? 'tt--scene' : 'tt--white'}`}>
            <img src={imageSrc(t.image)} alt="" />
            <span className="tt__txt">
              <strong>{t.name}</strong>
              <em>Comprar <Icon name="arrowRight" size={14} /></em>
            </span>
          </Link>
        ))}
      </div>
      <div className="tpills">
        {PILLS.map((p) => (
          <Link key={p.name} to={p.to} className="tpill">
            <span className="tpill__ic"><Icon name={p.icon} size={20} /></span>
            <strong>{p.name}</strong>
            <Icon name="arrowRight" size={16} />
          </Link>
        ))}
      </div>
      <div className="tsec__more">
        <Link to="/catalogo" className="tbtn tbtn--line">Ver todo el catálogo</Link>
      </div>
    </section>
  )
}

/* ---------------- 4. ¿Qué es ARIA? ---------------- */

const WHAT = [
  'Fácil de usar desde la web o WhatsApp',
  'Marcas originales, garantía según el producto',
  'Recibo al instante en tu correo',
  'Un asesor real en cada etapa',
  'Envíos a todo el país',
]

function WhatIs() {
  return (
    <section className="wrap">
      <div className="twhat">
        <img className="twhat__img" src={imageSrc('grandlion')} alt="Producto disponible en ARIA" loading="lazy" />
        <div className="twhat__txt">
          <h2>¿Qué es ARIA?</h2>
          <p>
            Eliges en la web lo que necesitas, para tu casa, tu negocio o tu empresa. Te llega el recibo al correo, un
            asesor confirma la disponibilidad contigo y coordinan el pago y la entrega. En la web no se paga nada.
          </p>
          <ul>
            {WHAT.map((w) => (
              <li key={w}><Icon name="check" size={16} />{w}</li>
            ))}
          </ul>
          <div className="twhat__cta">
            <Link to="/como-comprar" className="tbtn tbtn--fill">Conoce cómo funciona</Link>
            <Link to="/catalogo" className="tbtn tbtn--ghost">Quiero comprar ahora</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 5. Cómo funciona ---------------- */

// Mismo orden que el proceso interno de ARIA
const HOW = [
  { t: 'Solicitud', d: 'Eliges lo que necesitas y envías tu requerimiento desde la web. Te llega el recibo de tu solicitud al correo.' },
  { t: 'Atención al cliente', d: 'Nuestro equipo revisa tu solicitud y te escribe por WhatsApp para entender bien lo que buscas.' },
  { t: 'Cotización', d: 'Te preparamos y enviamos la cotización con precio, disponibilidad y tiempo de entrega.' },
  { t: 'Logística', d: 'Una vez aprobada, revisamos, controlamos la calidad y embalamos tu producto.' },
  { t: 'Despacho', d: 'Retiras en nuestra sede o te lo enviamos. Sigues cada paso con tu número de solicitud.' },
]

function How() {
  return (
    <section className="tsec wrap">
      <header className="tsec__head">
        <p className="tsec__eyebrow">Cómo funciona</p>
        <h2 className="tsec__title">5 pasos. Sin complicaciones.</h2>
      </header>
      <ol className="tsteps">
        {HOW.map((s, i) => (
          <li key={s.t}>
            <span className="tsteps__n">{i + 1}</span>
            <h3>{s.t}</h3>
            <p>{s.d}</p>
          </li>
        ))}
      </ol>
      <div className="tsec__more">
        <Link to="/catalogo" className="tbtn tbtn--fill">Haz tu primer pedido</Link>
      </div>
    </section>
  )
}

/* ---------------- 6. La diferencia ---------------- */

const DIFF = [
  { k: 'Cómo compras', a: 'Eliges en la web y un asesor te confirma todo.', b: 'Buscas solo, sin saber si es de fiar.', c: '“Te paso el número, pero no sé si contesta…”' },
  { k: 'Productos originales', a: 'Marcas originales, con la garantía de cada producto.', b: 'Algunos sí, otros… depende del vendedor.', c: 'Sin forma de comprobarlo.' },
  { k: 'Recibo', a: 'Recibo al instante en tu correo.', b: 'Varía por vendedor.', c: 'Sin recibo.' },
  { k: 'Seguimiento', a: 'Número de pedido y estado en línea.', b: 'Por tu cuenta.', c: 'Esperar y preguntar.' },
]

function Difference() {
  return (
    <section className="tsec wrap">
      <header className="tsec__head">
        <h2 className="tsec__title">La diferencia entre comprar y arriesgar.</h2>
        <p className="tsec__lead">Eliges una vez. Un asesor te acompaña. Recibes lo que pediste.</p>
      </header>
      <div className="tdiff" role="table" aria-label="ARIA comparado con otras formas de comprar">
        <div className="tdiff__row tdiff__head" role="row">
          <span role="columnheader" />
          <span role="columnheader" className="tdiff__us">ARIA</span>
          <span role="columnheader">Marketplace</span>
          <span role="columnheader">El contacto que te pasaron</span>
        </div>
        {DIFF.map((r) => (
          <div key={r.k} className="tdiff__row" role="row">
            <span role="rowheader" className="tdiff__k">{r.k}</span>
            <span role="cell" className="tdiff__us"><Icon name="check" size={16} />{r.a}</span>
            <span role="cell" className="tdiff__mid"><span className="tdiff__q">?</span>{r.b}</span>
            <span role="cell" className="tdiff__no"><Icon name="close" size={14} />{r.c}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ---------------- 7. Confianza ---------------- */

const TRUST = ['Marcas originales', 'Garantía según el producto', 'Revisión antes de entregar', 'Asesor dedicado']

function Trust() {
  return (
    <section className="ttrust">
      <div className="wrap ttrust__in">
        <h2>En ARIA no se vende cualquier cosa.</h2>
        <ul>
          {TRUST.map((t) => (
            <li key={t}><Icon name="check" size={18} />{t}</li>
          ))}
        </ul>
        <p>Solo trabajamos con marcas originales. Y solo lo mejor llega a tus manos.</p>
      </div>
    </section>
  )
}

/* ---------------- 8. Aliados ---------------- */

function Join() {
  const { site } = useStore()
  return (
    <section className="tsec wrap">
      <div className="tjoin">
        <p className="tsec__eyebrow">Trabaja con ARIA</p>
        <h2>¿Tienes un negocio, un taller o una flota?<span>Hazte aliado.</span></h2>
        <p>Precios por volumen, despacho prioritario y un asesor dedicado para tu empresa. Escríbenos y te armamos una propuesta.</p>
        <div className="tjoin__cta">
          <Link to="/aliados" className="tbtn tbtn--fill">Postularme ahora</Link>
          <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer" className="tbtn tbtn--line">Escribir por WhatsApp</a>
        </div>
      </div>
    </section>
  )
}
