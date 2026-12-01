import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { ProductCard, ProductShot } from '../components/ProductCard'
import { IVA, imageSrc, money, slugByCategory } from '../data/products'
import { unitPrice, useCart } from '../state/cart'
import { useStore } from '../state/store'
import NotFound from './NotFound'
import './pages.css'

function Finance({ price }: { price: number }) {
  const [down, setDown] = useState(30)
  const [months, setMonths] = useState(12)
  const fee = (price * (1 - down / 100)) / months
  return (
    <div className="box finance">
      <h2 className="pdp__h">Simula tu financiación</h2>
      <label className="field">
        <span className="finance__row"><span>Inicial</span><strong className="num">{down} % ({money((price * down) / 100)})</strong></span>
        <input type="range" min={20} max={70} step={5} value={down} onChange={(e) => setDown(+e.target.value)} />
      </label>
      <label className="field">
        <span className="finance__row"><span>Plazo</span><strong className="num">{months} meses</strong></span>
        <input type="range" min={6} max={36} step={6} value={months} onChange={(e) => setMonths(+e.target.value)} />
      </label>
      <hr className="rule" />
      <div className="finance__row" style={{ alignItems: 'baseline' }}>
        <span>Cuota mensual estimada</span>
        <span className="finance__fee num">{money(fee)}</span>
      </div>
      <p className="field__hint">Simulación sin intereses, sujeta a aprobación. Un asesor te confirma las condiciones.</p>
    </div>
  )
}

export default function ProductPage() {
  const { slug = '' } = useParams()
  const { bySlug, products, site } = useStore()
  const p = bySlug.get(slug)
  const [qty, setQty] = useState(1)
  const [pic, setPic] = useState<string | null>(null)
  const [code, setCode] = useState<string | undefined>(undefined)
  const { add, clearAdded } = useCart()
  const nav = useNavigate()
  if (!p) return <NotFound />

  const variant = p.variants?.find((v) => v.code === code) ?? p.variants?.[0]
  const price = unitPrice(p, variant?.code)
  const related = products.filter((x) => x.category === p.category && x.id !== p.id && (x.sub === p.sub || !p.sub)).slice(0, 4)
  const buyNow = () => {
    add(p.id, qty, variant?.code)
    clearAdded()
    nav(price !== null ? '/pedido' : '/pedido?tipo=cotizacion')
  }
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hola ARIA, me interesa: ${p.brand} ${p.name}${variant ? ` (código ${variant.code})` : ''}.`)}`

  return (
    <>
      <div className="wrap">
        <nav className="phead__crumb" aria-label="Ruta" style={{ paddingTop: 28, marginBottom: 0 }}>
          <Link to="/">Inicio</Link><span aria-hidden="true">/</span>
          <Link to={`/catalogo/${slugByCategory.get(p.category)}`}>{p.category}</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{p.name}</span>
        </nav>
        <div className="pdp">
          <div className="pdp__media">
            <ProductShot product={pic ? { ...p, image: pic } : p} eager />
            {p.gallery && p.gallery.length > 1 ? (
              <div className="pdp__thumbs" role="group" aria-label="Más fotos">
                {p.gallery.map((g) => (
                  <button key={g} className="pdp__thumb" aria-pressed={(pic ?? p.image) === g} onClick={() => setPic(g)} aria-label="Ver foto">
                    <img src={imageSrc(g)} alt="" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="pdp__info">
            <p className="pcard__meta">{p.brand}<span className="pcard__used">{p.condition}</span>{p.sub ? <span className="pcard__sub">{p.sub}</span> : null}</p>
            <h1 className="pdp__title display">{p.name}</h1>
            <p className="sec__lead">{p.description}</p>

            {p.variants && p.variants.length > 1 ? (
              <fieldset className="variants">
                <legend className="field__label">Elige la medida</legend>
                <div className="variants__list">
                  {p.variants.map((v) => (
                    <button key={v.code} type="button" className="variant" aria-pressed={variant?.code === v.code} onClick={() => setCode(v.code)}>
                      <span className="variant__code">{v.code}</span>
                      <span className="variant__size">{v.size || 'Estándar'}</span>
                      <span className="variant__price num">{v.price ? money(v.price) : 'Consultar'}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : null}

            <div>
              {price !== null ? (
                <>
                  <p className="pdp__price num">{money(price)}</p>
                  <p className="pdp__tax num">{money(price * (1 + IVA))} con IVA incluido{p.category === 'Ferretería' ? '. Precio de referencia a tasa BCV del día.' : '.'}</p>
                </>
              ) : (
                <>
                  <p className="pdp__price pdp__price--ask">Precio a consultar</p>
                  <p className="pdp__tax">Agrégalo a tu cotización y te respondemos con el precio del día en menos de 24 horas.</p>
                </>
              )}
            </div>
            <div className="pdp__buy">
              <div className="stepper" role="group" aria-label="Cantidad">
                <button aria-label="Quitar uno" onClick={() => setQty((q) => Math.max(1, q - 1))}><Icon name="minus" size={18} /></button>
                <output aria-live="polite">{qty}</output>
                <button aria-label="Agregar uno" onClick={() => setQty((q) => q + 1)}><Icon name="plus" size={18} /></button>
              </div>
              <button className="btn" onClick={() => add(p.id, qty, variant?.code)}>{price !== null ? 'Agregar al carrito' : 'Agregar a cotización'}</button>
              <button className="btn btn--line" onClick={buyNow}>{price !== null ? 'Comprar ahora' : 'Cotizar ahora'}</button>
            </div>
            {typeof p.stock === 'number' ? (
              <p className={`pdp__stock${p.stock < 1 ? ' pdp__stock--out' : ''}`}>
                <span aria-hidden="true" />
                {p.stock < 1 ? 'Agotado por ahora: pídelo y te avisamos cuando llegue' : p.stock <= 3 ? `Quedan pocas unidades (${p.stock})` : 'Disponible para entrega inmediata'}
              </p>
            ) : null}
            <a className="link pdp__wa" href={wa} target="_blank" rel="noreferrer"><Icon name="chat" size={18} /> Preguntar por WhatsApp</a>
            <ul className="feature-list" style={{ fontSize: 'var(--fs-sm)' }}>
              {p.specs['Garantía'] ? <li><Icon name="shield" size={18} /> Garantía: {p.specs['Garantía']}</li> : <li><Icon name="shield" size={18} /> Garantía de fábrica</li>}
              <li><Icon name="truck" size={18} /> Retiro gratis en tienda o envío a todo el país</li>
              <li><Icon name="card" size={18} /> Sin pagos en la web: recibes tu factura y un asesor acuerda el pago contigo</li>
              <li><Icon name="doc" size={18} /> Factura en tu correo y seguimiento en línea</li>
            </ul>
            {p.features?.length ? (
              <div>
                <h2 className="pdp__h">Características</h2>
                <ul className="feature-list" style={{ fontSize: 'var(--fs-sm)' }}>
                  {p.features.map((f) => <li key={f}><Icon name="check" size={18} /> {f}</li>)}
                </ul>
              </div>
            ) : null}
            {Object.keys(p.specs).length ? (
              <div>
                <h2 className="pdp__h">Ficha técnica</h2>
                <table className="spec">
                  <tbody>
                    <tr><th scope="row">Marca</th><td>{p.brand}</td></tr>
                    {Object.entries(p.specs).map(([k, v]) => (
                      <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {price !== null && price >= 1000 ? <Finance price={price} /> : null}
          </div>
        </div>
      </div>
      <div className="pdp__sticky" aria-hidden="false">
        <div>
          <strong>{p.name}</strong>
          <span className="num">{price !== null ? money(price) : 'Precio a consultar'}</span>
        </div>
        <button className="btn" onClick={buyNow}>{price !== null ? 'Comprar' : 'Cotizar'}</button>
      </div>
      {related.length ? (
        <section className="sec wrap">
          <div className="sec__head sec__head--row">
            <h2 className="sec__title">También en {p.sub?.toLowerCase() ?? p.category.toLowerCase()}.</h2>
            <Link to={`/catalogo/${slugByCategory.get(p.category)}`} className="btn btn--line btn--sm">Ver todos</Link>
          </div>
          <div className="pgrid">
            {related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </section>
      ) : null}
    </>
  )
}
