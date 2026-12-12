import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { money } from '../data/products'
import { db } from '../lib/db'
import { encodeInvoice } from '../lib/invoiceLink'
import { useAuth } from '../state/auth'
import { useCart, type Invoice } from '../state/cart'
import { useStore } from '../state/store'
import './pages.css'

/** Mi cuenta: datos del cliente y sus recibos y cotizaciones */
export default function Account() {
  const { user, ready, signOut, updateProfile } = useAuth()
  const { invoices } = useCart()
  const { statusOf, site } = useStore()
  const nav = useNavigate()
  const [orders, setOrders] = useState<Invoice[]>([])
  const [edit, setEdit] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', doc: '' })

  useEffect(() => {
    if (!user) return
    setForm({ name: user.name, phone: user.phone, doc: user.doc })
    if (db) void db.from('orders').select('data').order('created_at', { ascending: false }).then(({ data }) => setOrders(((data ?? []) as { data: Invoice }[]).map((x) => x.data)))
    else setOrders(invoices.filter((i) => i.customer.email.toLowerCase() === user.email))
  }, [user, invoices])

  if (!ready) return <div className="loading" aria-busy="true" />
  if (!user) return <Navigate to="/cuenta/entrar" replace />

  return (
    <div className="apanel wrap">
      <header className="apanel__top">
        <div>
          <p className="phead__pill phead__pill--light">Mi cuenta</p>
          <h1>Hola, {user.name.split(' ')[0] || 'bienvenido'}.</h1>
          <p className="muted">{user.email}</p>
        </div>
        <button className="btn btn--line btn--sm" onClick={async () => { await signOut(); nav('/') }}><Icon name="logout" size={16} /> Cerrar sesión</button>
      </header>

      <section className="apanel__quick">
        <Link className="box" to="/catalogo"><span className="tico"><Icon name="search" size={20} /></span><h3>Explorar el catálogo</h3><p>Motos, vehículos, energía, ferretería y repuestos.</p></Link>
        <Link className="box" to="/carrito"><span className="tico"><Icon name="cart" size={20} /></span><h3>Mi carrito</h3><p>Revisa lo que elegiste y pide tu cotización.</p></Link>
        <a className="box" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer"><span className="tico"><Icon name="chat" size={20} /></span><h3>Hablar con un asesor</h3><p>Por WhatsApp, en horario de tienda.</p></a>
      </section>

      <div className="acc__grid">
        <section className="box">
          <h2 className="pdp__h">Mis recibos y cotizaciones</h2>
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
          ) : <p className="muted">Todavía no tienes recibos ni cotizaciones. Cuando pidas algo, aparece aquí.</p>}
        </section>
        <section className="box">
          <div className="card__row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 className="pdp__h">Mis datos</h2>
            {!edit ? <button className="linkbtn" onClick={() => setEdit(true)}>Editar</button> : null}
          </div>
          {edit ? (
            <form className="form" onSubmit={async (e) => { e.preventDefault(); await updateProfile(form); setEdit(false) }}>
              <label className="field"><span className="field__label">Nombre</span><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label className="field"><span className="field__label">Cédula o RIF</span><input className="input" value={form.doc} onChange={(e) => setForm({ ...form, doc: e.target.value })} /></label>
              <label className="field"><span className="field__label">Teléfono</span><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
              <div style={{ display: 'flex', gap: 8 }}><button className="btn btn--sm">Guardar</button><button type="button" className="btn btn--line btn--sm" onClick={() => setEdit(false)}>Cancelar</button></div>
            </form>
          ) : (
            <dl className="acc__dl">
              <dt>Nombre</dt><dd>{user.name}</dd>
              <dt>Cédula o RIF</dt><dd>{user.doc || '—'}</dd>
              <dt>Teléfono</dt><dd>{user.phone || '—'}</dd>
              <dt>Correo</dt><dd>{user.email}</dd>
            </dl>
          )}
        </section>
      </div>
    </div>
  )
}
