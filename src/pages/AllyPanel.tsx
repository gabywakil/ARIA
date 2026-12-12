import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { money } from '../data/products'
import { db } from '../lib/db'
import { useCart, type Invoice } from '../state/cart'
import { useStore, type AllyRequest } from '../state/store'
import { ALLY_SESSION } from './AllyLogin'
import { encodeInvoice } from '../lib/invoiceLink'
import './pages.css'

const STATUS: Record<AllyRequest['status'], { t: string; d: string; step: number }> = {
  Nueva: { t: 'En revisión', d: 'Estamos revisando tus datos. Un asesor te escribe por WhatsApp en menos de 24 horas hábiles.', step: 1 },
  Aprobada: { t: 'Aliado activo', d: 'Tu cuenta está aprobada. Ya puedes comprar con tus condiciones de aliado.', step: 3 },
  Rechazada: { t: 'No aprobada', d: 'Por ahora no pudimos aprobar tu solicitud. Escríbenos y te explicamos.', step: 0 },
}

/** Panel del aliado: estado de su cuenta, accesos rápidos y sus pedidos */
export default function AllyPanel() {
  const { data, site, statusOf } = useStore()
  const { invoices } = useCart()
  const nav = useNavigate()
  const [email, setEmail] = useState<string | null | undefined>(() => (db ? undefined : (() => { try { return sessionStorage.getItem(ALLY_SESSION) } catch { return null } })()))
  const [ally, setAlly] = useState<AllyRequest | null>(null)
  const [orders, setOrders] = useState<Invoice[]>([])

  useEffect(() => {
    if (!db) return
    void db.auth.getSession().then(async ({ data: s }) => {
      const e = s.session?.user.email ?? null
      setEmail(e)
      if (!e) return
      const [a, o] = await Promise.all([
        db!.from('allies').select('id,data,status').order('created_at', { ascending: false }).limit(1),
        db!.from('orders').select('data').order('created_at', { ascending: false }),
      ])
      const row = a.data?.[0] as { id: string; data: AllyRequest; status: AllyRequest['status'] } | undefined
      if (row) setAlly({ ...row.data, id: row.id, status: row.status })
      setOrders(((o.data ?? []) as { data: Invoice }[]).map((x) => x.data))
    })
  }, [])

  useEffect(() => {
    if (db || !email) return
    setAlly(data.allies.find((a) => a.email.toLowerCase() === email) ?? null)
    setOrders(invoices.filter((i) => i.customer.email.toLowerCase() === email))
  }, [email, data.allies, invoices])

  if (email === undefined) return <div className="loading" aria-busy="true" />
  if (!email) return <Navigate to="/aliados/entrar" replace />
  const st = ally ? STATUS[ally.status] : null
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hola ARIA, soy aliado${ally ? ` (${ally.company})` : ''}.`)}`

  return (
    <div className="apanel wrap">
      <header className="apanel__top">
        <div>
          <p className="phead__pill phead__pill--light">Panel de aliado</p>
          <h1>Hola{ally ? `, ${ally.contact.split(' ')[0]}` : ''}.</h1>
          <p className="muted">{ally ? ally.company : email}</p>
        </div>
        <button className="btn btn--line btn--sm" onClick={async () => {
          if (db) await db.auth.signOut()
          try { sessionStorage.removeItem(ALLY_SESSION) } catch { /* nada */ }
          nav('/aliados')
        }}><Icon name="logout" size={16} /> Salir</button>
      </header>

      <section className={`apanel__status box${ally?.status === 'Aprobada' ? ' is-ok' : ''}`}>
        <div>
          <span className="apanel__badge">{st?.t ?? 'Sin postulación'}</span>
          <p>{st?.d ?? 'No encontramos una postulación con tu correo. Si te acabas de registrar, espera unos segundos y recarga.'}</p>
        </div>
        <ol className="apanel__steps">
          {['Postulación enviada', 'En revisión', 'Aprobado'].map((t, i) => <li key={t} className={st && st.step >= i + 1 ? 'is-done' : ''}><span>{i + 1}</span>{t}</li>)}
        </ol>
      </section>

      <section className="apanel__quick">
        <Link className="box" to="/catalogo"><span className="tico"><Icon name="cart" size={20} /></span><h3>Hacer un pedido</h3><p>Elige productos y te llega tu recibo al correo.</p></Link>
        <Link className="box" to="/empresas#solicitud"><span className="tico"><Icon name="doc" size={20} /></span><h3>Cotizar por volumen</h3><p>Flotas, obras y compras grandes.</p></Link>
        <a className="box" href={wa} target="_blank" rel="noreferrer"><span className="tico"><Icon name="chat" size={20} /></span><h3>Hablar con mi asesor</h3><p>Por WhatsApp, en horario de tienda.</p></a>
      </section>

      <section className="box">
        <h2 className="pdp__h">Mis pedidos y cotizaciones</h2>
        {orders.length ? (
          <ul className="mini">
            {orders.map((o) => (
              <li key={o.number}>
                <span><strong>{o.number}</strong><small className="muted">{o.date} · {o.lines.length} {o.lines.length === 1 ? 'producto' : 'productos'}</small></span>
                <span className="num">{o.total ? money(o.total) : 'Por cotizar'}</span>
                <Link className="link" to={`/recibo/${o.number}?d=${encodeInvoice(o)}`}>{o.kind === 'Factura' ? statusOf(o.number) : 'Cotización'}</Link>
              </li>
            ))}
          </ul>
        ) : <p className="muted">Todavía no tienes pedidos. Cuando hagas uno con este correo ({email}), aparece aquí.</p>}
      </section>
    </div>
  )
}
