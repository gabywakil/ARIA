import { Link, useNavigate } from 'react-router-dom'
import { Flow } from '../components/Flow'
import { Icon } from '../components/Icon'
import { ProductShot } from '../components/ProductCard'
import { docName, lineName, useCart } from '../state/cart'
import { useStore } from '../state/store'
import { MinOrder } from '../components/MinOrder'
import './pages.css'

export default function Cart() {
  const { lines, count, pending, setQty, remove, invoices } = useCart()
  const { byId } = useStore()
  const nav = useNavigate()

  return (
    <div className="wrap">
      <div style={{ paddingTop: 40 }}>
        <Flow step={1} />
        <h1 className="phead__title">Tu carrito</h1>
      </div>
      {count === 0 ? (
        <div className="empty">
          <p className="sec__lead">Todavía no agregas productos. Explora el catálogo y vuelve cuando quieras: el carrito se guarda en este dispositivo.</p>
          <Link className="btn" to="/catalogo">Ir al catálogo</Link>
        </div>
      ) : (
        <div className="cart">
          <ul className="cart__lines">
            {lines.map((l) => {
              const p = byId.get(l.id)!
              return (
                <li key={l.key} className="cline">
                  <Link to={`/producto/${p.slug}`}><ProductShot product={p} /></Link>
                  <div>
                    <Link to={`/producto/${p.slug}`} className="cline__name">{lineName(p, l.code)}</Link>
                    <p className="cline__unit">{p.brand}</p>
                    <div className="cline__ctrl">
                      <div className="stepper" role="group" aria-label={`Cantidad de ${p.name}`}>
                        <button aria-label="Quitar uno" onClick={() => setQty(l.key, l.qty - 1)}><Icon name="minus" size={18} /></button>
                        <output>{l.qty}</output>
                        <button aria-label="Agregar uno" onClick={() => setQty(l.key, l.qty + 1)}><Icon name="plus" size={18} /></button>
                      </div>
                      <button className="cline__rm" onClick={() => remove(l.key)}>Quitar</button>
                    </div>
                  </div>
                  
                </li>
              )
            })}
          </ul>
          <aside className="summary box" aria-label="Resumen">
            <h2 className="pdp__h">Resumen</h2>
            <div className="totals">
              <div><span>Productos</span><span>{count}</span></div>
              <div className="totals__grand"><span>Precio</span><span>En tu recibo</span></div>
            </div>
            {lines.some((l) => byId.get(l.id)?.minOrder) ? <MinOrder amount={600} compact /> : null}
            {pending ? (
              <>
                <p className="notice" style={{ fontSize: 'var(--fs-sm)' }}>
                  <Icon name="doc" /> <span>Pide tu cotización: te llega al correo con el precio de cada producto.</span>
                </p>
                <button className="btn btn--block" onClick={() => nav('/pedido?tipo=cotizacion')}>Solicitar cotización</button>
              </>
            ) : (
              <>
                <button className="btn btn--block" onClick={() => nav('/pedido?tipo=factura')}>Hacer mi pedido</button>
                <button className="btn btn--line btn--block" onClick={() => nav('/pedido?tipo=cotizacion')}>Solicitar cotización</button>
              </>
            )}
            <p className="field__hint">En la web no se paga nada: te llega el recibo o la cotización en tu correo, en PDF, y un asesor te contacta para acordar el pago.</p>
          </aside>
        </div>
      )}

      {invoices.length ? (
        <section style={{ paddingBottom: 'var(--section)' }}>
          <h2 className="sec__title" style={{ fontSize: 'var(--fs-2xl)', marginBottom: 16 }}>Tu historial</h2>
          <div className="scrollx">
            <table className="hist">
              <thead><tr><th>Documento</th><th>Fecha</th><th>Tipo</th><th>Productos</th><th>Total</th></tr></thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.number}>
                    <td><Link to={`/recibo/${i.number}`}>{i.number}</Link></td>
                    <td>{i.date}</td>
                    <td>{docName(i.kind)}</td>
                    <td>{i.lines.reduce((s, x) => s + x.qty, 0)}</td>
                    <td>En tu recibo</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  )
}
