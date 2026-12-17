// Panel de administración de ARIA.
// Todo lo que se guarda aquí se refleja de inmediato en la web (mismo almacén).
// Hoy vive en este navegador; para varios administradores hace falta conectar un backend.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { Logo } from '../components/Logo'
import { CATEGORIES, imageSrc, money, priceLabel, type Category, type Product, type Variant } from '../data/products'
import { docName, useCart, type Invoice } from '../state/cart'
import { ORDER_STATUSES, useStore, type AllyRequest, type Lead, type OrderStatus } from '../state/store'
import { Timeline } from '../components/Timeline'
import { db, uploadPhoto } from '../lib/db'
import './admin.css'

const SESSION = 'aria:admin:session'
const DEMO = { email: 'admin@aria.com', pass: 'aria2026' }

/* ------------------------------------------------------------------ datos */

/** Pedidos y cotizaciones: de la base de datos si hay Supabase; si no, los de este navegador */
function useInvoices(): Invoice[] {
  const { remote, data } = useStore()
  const { invoices } = useCart()
  return remote ? data.orders : invoices
}

/* ------------------------------------------------------------------ acceso */

function Login({ onOk }: { onOk: (name: string) => void }) {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <div className="adm-login">
      <form
        className="adm-login__form"
        onSubmit={async (e) => {
          e.preventDefault()
          setErr('')
          if (db) {
            setBusy(true)
            const { error } = await db.auth.signInWithPassword({ email: email.trim(), password: pass })
            if (error) { setBusy(false); return setErr('Correo o contraseña incorrectos.') }
            const { data: ok } = await db.rpc('is_admin')
            setBusy(false)
            if (!ok) { await db.auth.signOut(); return setErr('Este usuario no tiene acceso al panel.') }
            onOk(email.trim())
          } else if (email.trim().toLowerCase() === DEMO.email && pass === DEMO.pass) {
            try { sessionStorage.setItem(SESSION, '1') } catch { /* sin almacenamiento */ }
            onOk(email.trim())
          } else setErr('Correo o contraseña incorrectos.')
        }}
      >
        <Logo />
        <p className="adm-login__eyebrow">Panel de administración</p>
        <h1>Bienvenido de vuelta</h1>
        <p className="muted">Entra con tu correo y tu contraseña.</p>
        <label className="field"><span className="field__label">Correo</span><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span className="field__label">Contraseña</span><input className="input" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
        {err ? <p className="field__error" role="alert">{err}</p> : null}
        <button className="btn btn--block" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar al panel'}</button>
        {!db ? <p className="field__hint">Modo demostración: {DEMO.email} / {DEMO.pass}</p> : null}
        <Link className="link" to="/">Volver a la web</Link>
      </form>
      <div className="adm-login__side">
        <div>
          <p className="adm-login__eyebrow">ARIA Inventory &amp; Mobility</p>
          <h2>Tu tienda, en un solo lugar.</h2>
          <ul>
            <li><Icon name="check" size={16} /> Publica productos con fotos y precios</li>
            <li><Icon name="check" size={16} /> Atiende pedidos y cotizaciones</li>
            <li><Icon name="check" size={16} /> Aprueba aliados y contacta empresas</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ marco */

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/admin', label: 'Resumen', icon: 'grid' },
  { to: '/admin/productos', label: 'Productos', icon: 'tag' },
  { to: '/admin/pedidos', label: 'Solicitudes', icon: 'doc' },
  { to: '/admin/clientes', label: 'Clientes', icon: 'users' },
  { to: '/admin/aliados', label: 'Aliados', icon: 'shield' },
  { to: '/admin/contenido', label: 'Contenido', icon: 'wrench' },
]

export default function Admin() {
  const [user, setUser] = useState<string | null>(() => {
    if (db) return null
    try { return sessionStorage.getItem(SESSION) === '1' ? DEMO.email : null } catch { return null }
  })
  const [checking, setChecking] = useState(Boolean(db))
  const { refreshAdmin, data } = useStore()
  const invoices = useInvoices()
  const nav = useNavigate()
  const loc = useLocation()
  const [q, setQ] = useState('')

  // Sesión guardada de Supabase
  useEffect(() => {
    if (!db) return
    void db.auth.getSession().then(async ({ data: s }) => {
      const email = s.session?.user.email
      if (email) {
        const { data: ok } = await db!.rpc('is_admin')
        if (ok) setUser(email)
      }
      setChecking(false)
    })
  }, [])
  useEffect(() => { if (user) void refreshAdmin() }, [user, refreshAdmin])

  if (checking) return <div className="adm-boot" aria-busy="true"><span className="adm-boot__dot" /></div>
  if (!user) return <Login onOk={setUser} />
  const pending = invoices.filter((i) => i.kind === 'Cotización').length + data.allies.filter((a) => a.status === 'Nueva').length
  const name = data.content.name ? 'ARIA' : 'ARIA'
  const page = NAV.find((n) => (n.to === '/admin' ? loc.pathname === '/admin' || loc.pathname === '/admin/' : loc.pathname.startsWith(n.to)))
  return (
    <div className="adm">
      <div className="adm__reveal" aria-hidden="true" />
      <aside className="adm__side" aria-label="Menú del panel">
        <Link to="/admin" className="adm__mark" aria-label="Resumen"><span>A</span></Link>
        <nav className="adm__nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/admin'} className="adm__ico" data-tip={n.label} aria-label={n.label}>
              <Icon name={n.icon} size={19} />
            </NavLink>
          ))}
        </nav>
        <div className="adm__foot">
          <a className="adm__ico" href="#/" target="_blank" rel="noreferrer" data-tip="Ver la web" aria-label="Ver la web"><Icon name="eye" size={19} /></a>
          <button className="adm__ico" data-tip="Salir" aria-label="Salir" onClick={async () => {
            if (db) await db.auth.signOut()
            try { sessionStorage.removeItem(SESSION) } catch { /* nada */ }
            setUser(null); nav('/admin')
          }}><Icon name="logout" size={19} /></button>
          <span className="adm__avatar" title={user}>{user.slice(0, 1).toUpperCase()}</span>
        </div>
      </aside>
      <div className="adm__main">
        <header className="adm-top">
          <div className="adm-top__hi" key={page?.to}>
            <h1>{page?.to === '/admin' || !page ? `Hola, ${name}!` : page.label}</h1>
            <p className="muted">{page?.to === '/admin' || !page ? 'Esto es lo que está pasando hoy en tu tienda.' : HINTS[page.label]}</p>
          </div>
          <form className="adm-top__search" role="search" onSubmit={(e) => { e.preventDefault(); nav(`/admin/productos?q=${encodeURIComponent(q)}`) }}>
            <input placeholder="Buscar productos…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar productos" />
            <button aria-label="Buscar"><Icon name="search" size={16} /></button>
          </form>
          <Link className="adm-top__btn" to="/admin/pedidos" aria-label="Pendientes">
            <Icon name="bell" size={18} />
            {pending ? <span className="adm-top__dot">{pending > 9 ? '9+' : pending}</span> : null}
          </Link>
        </header>
        <main className="adm__page" key={loc.pathname}>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="productos" element={<Products />} />
            <Route path="pedidos" element={<Orders />} />
            <Route path="clientes" element={<Customers />} />
            <Route path="aliados" element={<Allies />} />
            <Route path="contenido" element={<Content />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

const HINTS: Record<string, string> = {
  Productos: 'Publica, edita precios y fotos, u oculta productos de la web.',
  Solicitudes: 'Solicitudes que llegaron desde la web: revísalas, cotiza y avanza su estado.',
  Clientes: 'Quién tiene cuenta y quién te envió solicitudes.',
  Aliados: 'Solicitudes para ser aliado de ARIA.',
  Contenido: 'Textos y datos de contacto que se ven en la web.',
}

function Head({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="adm-head">
      <div>
        <h2 className="adm-head__t">{title}</h2>
        {lead ? <p className="muted">{lead}</p> : null}
      </div>
      {children ? <div className="adm-head__act">{children}</div> : null}
    </header>
  )
}

/** Mensaje de WhatsApp listo según el paso en que va la solicitud */
const WA_BY_STATUS: Partial<Record<string, (n: string, num: string) => string>> = {
  'Solicitud recibida': (n, num) => `¡Hola ${n}! Te escribimos de ARIA. Recibimos tu solicitud ${num} y ya la estamos revisando. ¿Nos confirmas cantidades y si es para ti o para una empresa?`,
  'En revisión': (n, num) => `¡Hola ${n}! Seguimos con tu solicitud ${num}. En breve te enviamos la cotización con precio, disponibilidad y tiempo de entrega.`,
  'Cotización enviada': (n, num) => `¡Hola ${n}! Te enviamos la cotización de tu solicitud ${num}. ¿La revisaste? Cuando la apruebes coordinamos el pago y la entrega.`,
  'En logística': (n, num) => `¡Hola ${n}! Tu solicitud ${num} fue aprobada: estamos revisando y embalando tu pedido.`,
  Despachado: (n, num) => `¡Hola ${n}! Tu pedido de la solicitud ${num} ya salió. ¡Gracias por confiar en ARIA!`,
}

/* ------------------------------------------------------------------ resumen */

const DAY = 86400000
function Dashboard() {
  const { allProducts, data, statusOf } = useStore()
  const invoices = useInvoices()
  const facturas = invoices.filter((i) => i.kind === 'Factura')
  const cotiz = invoices.filter((i) => i.kind === 'Cotización')
  const porAtender = facturas.filter((f) => !['Despachado', 'Cancelado'].includes(statusOf(f.number))).length
  const clientes = new Set(invoices.map((i) => i.customer.doc.toUpperCase())).size
  const pendientesAliados = data.allies.filter((a) => a.status === 'Nueva').length

  // Pedidos y cotizaciones de los últimos 7 días
  const now = new Date(); now.setHours(0, 0, 0, 0)
  const days = Array.from({ length: 7 }, (_, i) => new Date(now.getTime() - (6 - i) * DAY))
  const perDay = days.map((d) => invoices.filter((i) => { const t = new Date(i.createdAt ?? 0).getTime(); return t >= d.getTime() && t < d.getTime() + DAY }).length)
  const maxDay = Math.max(...perDay, 1)
  const best = perDay.indexOf(Math.max(...perDay))
  const [hover, setHover] = useState<number | null>(null)

  // Productos por categoría (dona)
  const byCat = CATEGORIES.map((c) => ({ c: c.name, n: allProducts.filter((p) => p.category === c.name).length })).filter((x) => x.n)
  const total = byCat.reduce((s, x) => s + x.n, 0) || 1
  const COLORS = ['#0a7a3c', '#2fd27a', '#9ad9b5', '#14181b', '#c9a34a', '#d9dcdf']
  let acc = 0

  return (
    <>
      <div className="kpis">
        <Kpi icon="card" label="Solicitudes" value={String(facturas.length)} hint={`${porAtender} por atender`} />
        <Kpi icon="doc" label="Cotización por enviar" value={String(facturas.filter((f) => ['Solicitud recibida', 'En revisión'].includes(statusOf(f.number))).length)} hint={`${cotiz.length} cotizaciones anteriores`} />
        <Kpi icon="users" label="Clientes" value={String(clientes)} hint={`${data.leads.filter((l) => l.status === 'Nueva').length} empresas por contactar`} />
        <Kpi icon="shield" label="Aliados por revisar" value={String(pendientesAliados)} hint={`${data.allies.length} solicitudes en total`} />
      </div>
      <div className="adm-grid adm-grid--main">
        <section className="card">
          <div className="card__row"><div><h3 className="card__t">Solicitudes de la semana</h3><p className="muted card__s">Solicitudes por día</p></div></div>
          <div className="vbars" onMouseLeave={() => setHover(null)}>
            {perDay.map((n, i) => (
              <div key={i} className={`vbars__col${i === best && n ? ' is-best' : ''}`} onMouseEnter={() => setHover(i)}>
                {hover === i ? <span className="vbars__tip">{n} {n === 1 ? 'documento' : 'documentos'}</span> : null}
                <span className="vbars__bar" style={{ height: `${Math.max(6, (n / maxDay) * 100)}%`, animationDelay: `${i * 60}ms` }} />
                <span className="vbars__d">{days[i].toLocaleDateString('es-VE', { weekday: 'short' }).replace('.', '')}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="card">
          <div className="card__row"><div><h3 className="card__t">Catálogo</h3><p className="muted card__s">Productos por categoría</p></div><Link className="link" to="/admin/productos">Ver</Link></div>
          <div className="donut">
            <svg viewBox="0 0 42 42" className="donut__svg" aria-hidden="true">
              {byCat.map((x, i) => {
                const len = (x.n / total) * 100
                const el = <circle key={x.c} cx="21" cy="21" r="15.915" fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="6" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={25 - acc} style={{ animationDelay: `${i * 90}ms` }} />
                acc += len
                return el
              })}
            </svg>
            <div className="donut__c"><b className="num">{allProducts.length}</b><small>productos</small></div>
            <ul className="donut__l">
              {byCat.map((x, i) => <li key={x.c}><i style={{ background: COLORS[i % COLORS.length] }} />{x.c}<b className="num">{x.n}</b></li>)}
            </ul>
          </div>
          {allProducts.filter((p) => !p.image).length ? <p className="field__hint" style={{ marginTop: 12 }}><Link className="link" to="/admin/productos">{allProducts.filter((p) => !p.image).length} productos sin foto</Link> están ocultos de la web hasta que les subas una.</p> : null}
        </section>
      </div>
      <div className="adm-grid">
        <section className="card">
          <div className="card__row"><h3 className="card__t">Últimos pedidos</h3><Link className="link" to="/admin/pedidos">Ver todos</Link></div>
          {invoices.length ? (
            <ul className="mini">
              {invoices.slice(0, 6).map((i) => (
                <li key={i.number}>
                  <span><strong>{i.number}</strong><small className="muted">{i.customer.name}</small></span>
                  <span className="num">{i.total ? money(i.total) : 'Por cotizar'}</span>
                  <StatusPill s={i.kind === 'Factura' ? statusOf(i.number) : 'Cotización'} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Aún no hay pedidos. Cuando alguien genere un recibo o una cotización en la web, aparece aquí.</p>
          )}
        </section>
        <section className="card">
          <div className="card__row"><h3 className="card__t">Aliados por revisar</h3><Link className="link" to="/admin/aliados">Ver todos</Link></div>
          {data.allies.filter((a) => a.status === 'Nueva').length ? (
            <ul className="mini">
              {data.allies.filter((a) => a.status === 'Nueva').slice(0, 6).map((a) => (
                <li key={a.id}><span><strong>{a.company}</strong><small className="muted">{a.contact} · {a.city}</small></span><span className="muted">{a.date}</span><StatusPill s={a.status} /></li>
              ))}
            </ul>
          ) : <p className="muted">No hay solicitudes nuevas.</p>}
        </section>
      </div>
    </>
  )
}

function Kpi({ icon, label, value, hint }: { icon: IconName; label: string; value: string; hint: string }) {
  return (
    <div className="kpi">
      <span className="kpi__top"><span className="kpi__ico"><Icon name={icon} size={16} /></span><span className="kpi__l">{label}</span></span>
      <b className="kpi__v num">{value}</b>
      <span className="kpi__h">{hint}</span>
    </div>
  )
}

function StatusPill({ s }: { s: string }) {
  const cls = ['Cotización enviada', 'En logística', 'Despachado', 'Aprobada', 'Cerrada'].includes(s) ? 'pill--ok' : s === 'Cancelado' || s === 'Rechazada' ? 'pill--off' : 'pill--wait'
  return <span className={`pill ${cls}`}>{s}</span>
}

/* ------------------------------------------------------------------ productos */

const EMPTY_PRODUCT = (): Product => ({
  id: Date.now(),
  slug: '',
  category: 'Motos',
  brand: '',
  name: '',
  price: null,
  image: '',
  condition: 'Nuevo',
  highlight: '',
  description: '',
  specs: {},
})

const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function Products() {
  const { allProducts, saveProduct, deleteProduct, restoreProduct } = useStore()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [cat, setCat] = useState<'Todas' | Category>('Todas')
  const [only, setOnly] = useState<'' | 'foto' | 'ocultos' | 'minimo'>('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [undo, setUndo] = useState<Product | null>(null)
  const [limit, setLimit] = useState(40)
  const dq = useDeferredValue(norm(q))
  const list = useMemo(
    () => allProducts.filter((p) =>
      (cat === 'Todas' || p.category === cat) &&
      (only !== 'foto' || !p.image) && (only !== 'ocultos' || p.hidden) && (only !== 'minimo' || p.minOrder) &&
      (!dq || norm(`${p.name} ${p.brand} ${p.sub ?? ''} ${p.highlight} ${p.variants?.map((v) => v.code).join(' ') ?? ''}`).includes(dq))),
    [allProducts, cat, dq, only],
  )
  const undoTimer = useRef(0)

  return (
    <>
      <Head title="Productos" lead={`${allProducts.length.toLocaleString('es-VE')} productos. Lo que cargues aquí aparece de inmediato en la web. Los precios son internos: en la web no se muestran.`}>
        <button className="btn" onClick={() => setEditing(EMPTY_PRODUCT())}><Icon name="plus" size={18} /> Nuevo producto</button>
      </Head>
      <div className="adm-tools">
        <label className="cat__search">
          <span className="vh">Buscar</span>
          <Icon name="search" size={18} />
          <input className="input" type="search" placeholder="Buscar por nombre, marca o código" value={q} onChange={(e) => { setQ(e.target.value); setLimit(40) }} />
        </label>
        <div className="seg adm-tools__seg" role="group" aria-label="Categoría">
          {(['Todas', ...CATEGORIES.map((c) => c.name)] as const).map((c) => (
            <button key={c} className="seg__opt seg__opt--sm" aria-pressed={cat === c} onClick={() => { setCat(c); setLimit(40) }}>{c}</button>
          ))}
        </div>
        <div className="seg adm-tools__seg" role="group" aria-label="Mostrar solo">
          {([['', 'Todos'], ['foto', `Sin foto (${allProducts.filter((p) => !p.image).length})`], ['ocultos', `Ocultos (${allProducts.filter((p) => p.hidden).length})`], ['minimo', 'Pedido mínimo']] as const).map(([k, l]) => (
            <button key={k} className="seg__opt seg__opt--sm" aria-pressed={only === k} onClick={() => { setOnly(k); setLimit(40) }}>{l}</button>
          ))}
        </div>
      </div>
      <div className="card card--flush">
        <div className="scrollx">
          <table className="ptable">
            <thead>
              <tr><th>Producto</th><th>Categoría</th><th>Precio interno</th><th>Inventario</th><th>Visible</th><th><span className="vh">Acciones</span></th></tr>
            </thead>
            <tbody>
              {list.slice(0, limit).map((p) => (
                <tr key={p.id} className={p.hidden ? 'is-hidden' : ''}>
                  <td>
                    <button className="ptable__p" onClick={() => setEditing(p)}>
                      <span className="ptable__img">{imageSrc(p.image) ? <img src={imageSrc(p.image)} alt="" loading="lazy" /> : null}</span>
                      <span><strong>{p.name}</strong><small className="muted">{p.brand}{p.sub ? `, ${p.sub}` : ''}</small></span>
                    </button>
                  </td>
                  <td>{p.category}</td>
                  <td className="num">{priceLabel(p)}</td>
                  <td className="num">{p.stock ?? '—'}</td>
                  <td>
                    <label className="switch">
                      <input type="checkbox" checked={!p.hidden} onChange={(e) => saveProduct({ ...p, hidden: !e.target.checked })} aria-label={`Mostrar ${p.name} en la web`} />
                      <span />
                    </label>
                  </td>
                  <td className="ptable__act">
                    <button className="iconbtn" aria-label={`Editar ${p.name}`} onClick={() => setEditing(p)}><Icon name="wrench" size={17} /></button>
                    <button
                      className="iconbtn"
                      aria-label={`Eliminar ${p.name}`}
                      onClick={() => {
                        deleteProduct(p.id)
                        setUndo(p)
                        window.clearTimeout(undoTimer.current)
                        undoTimer.current = window.setTimeout(() => setUndo(null), 6000)
                      }}
                    >
                      <Icon name="close" size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.length > limit ? (
          <div className="card__more"><button className="btn btn--line btn--sm" onClick={() => setLimit((l) => l + 80)}>Ver más ({list.length - limit})</button></div>
        ) : null}
        {!list.length ? <p className="muted" style={{ padding: 24 }}>Ningún producto coincide con la búsqueda.</p> : null}
      </div>

      {undo ? (
        <div className="undo" role="status">
          <span>Eliminaste {undo.name}.</span>
          <button className="btn btn--sm btn--white" onClick={() => { restoreProduct(undo.id); setUndo(null) }}>Deshacer</button>
        </div>
      ) : null}

      {editing ? (
        <Editor
          product={editing}
          onClose={() => setEditing(null)}
          onSave={(p) => {
            saveProduct({ ...p, slug: p.slug || `${slugify(p.brand)}-${slugify(p.name)}-${String(p.id).slice(-4)}` })
            setEditing(null)
          }}
        />
      ) : null}
    </>
  )
}

/** Reduce la foto en el navegador antes de guardarla (máx. 900 px, WebP) */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onerror = () => reject(r.error)
    r.onload = () => {
      const img = new Image()
      img.onload = () => {
        const s = Math.min(1, 1400 / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * s)
        c.height = Math.round(img.height * s)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/webp', 0.88))
      }
      img.onerror = () => reject(new Error('imagen'))
      img.src = r.result as string
    }
    r.readAsDataURL(file)
  })
}

/** Sube una foto: con Supabase va a la carpeta de fotos; sin él queda dentro del producto */
async function storePhoto(file: File): Promise<string> {
  const data = await readImage(file)
  if (!db) return data
  const blob = await (await fetch(data)).blob()
  return uploadPhoto(blob, file.name.replace(/\.[^.]+$/, '') + '.webp')
}

function PhotoPicker({ p, set }: { p: Product; set: <K extends keyof Product>(k: K, v: Product[K]) => void }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const all = [p.image, ...(p.gallery ?? [])].filter(Boolean)
  const cover = p.image.endsWith('#cover')
  const put = (list: string[]) => { set('image', list[0] ?? ''); set('gallery', list.slice(1).length ? list.slice(1) : undefined) }
  return (
    <div className="ed-photos">
      <div className="ed-photos__grid">
        {all.map((src, i) => (
          <figure key={src + i} className={`ed-photo${i === 0 ? ' is-main' : ''}`}>
            <img src={imageSrc(src)} alt="" style={{ objectFit: i === 0 && cover ? 'cover' : 'contain' }} />
            {i === 0 ? <span className="ed-photo__tag">Principal</span> : <button type="button" className="ed-photo__main" onClick={() => put([src, ...all.filter((_, j) => j !== i)])}>Hacer principal</button>}
            <button type="button" className="ed-photo__rm" aria-label="Quitar foto" onClick={() => put(all.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button>
          </figure>
        ))}
        <label className={`ed-photo ed-photo--add${busy ? ' is-busy' : ''}`}>
          <Icon name={busy ? 'clock' : 'upload'} size={22} />
          <span>{busy ? 'Subiendo…' : all.length ? 'Agregar fotos' : 'Subir fotos'}</span>
          <input type="file" accept="image/*" multiple className="vh" disabled={busy} onChange={async (e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (!files.length) return
            setBusy(true); setErr('')
            try {
              const urls = await Promise.all(files.map(storePhoto))
              put([...all, ...urls])
            } catch {
              setErr('No pudimos subir la foto. Prueba con JPG o PNG.')
            }
            setBusy(false)
          }} />
        </label>
      </div>
      <label className="check" style={{ marginTop: 10 }}>
        <input type="checkbox" checked={cover} disabled={!p.image} onChange={(e) => set('image', e.target.checked ? p.image + '#cover' : p.image.replace(/#cover$/, ''))} />
        <span>La foto principal llena todo el cuadro (para fotos con fondo, como carros en la calle). Desmárcalo para fotos con fondo blanco.</span>
      </label>
      <p className="field__hint">Puedes subir varias a la vez. La primera es la que se ve en el catálogo; las demás salen en la ficha del producto.</p>
      {err ? <p className="field__error">{err}</p> : null}
    </div>
  )
}

function Editor({ product, onClose, onSave }: { product: Product; onClose: () => void; onSave: (p: Product) => void }) {
  const [p, setP] = useState<Product>(product)
  const [specs, setSpecs] = useState(() => Object.entries(product.specs).map(([k, v]) => ({ k, v })))
  const [variants, setVariants] = useState<Variant[]>(product.variants ?? [])
  const [tried, setTried] = useState(false)
  const isNew = !product.name
  const errs = { name: p.name.trim() ? '' : 'Escribe el nombre.', brand: p.brand.trim() ? '' : 'Escribe la marca.' }
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }))

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="ed-t" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <button className="sheet__scrim" aria-label="Cerrar" onClick={onClose} />
      <form
        className="sheet__panel"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setTried(true)
          if (errs.name || errs.brand) return
          onSave({
            ...p,
            specs: Object.fromEntries(specs.filter((s) => s.k.trim()).map((s) => [s.k.trim(), s.v.trim()])),
            variants: variants.filter((v) => v.code.trim()).length ? variants.filter((v) => v.code.trim()) : undefined,
          })
        }}
      >
        <header className="sheet__head">
          <h2 id="ed-t">{isNew ? 'Nuevo producto' : 'Editar producto'}</h2>
          <button type="button" className="iconbtn" aria-label="Cerrar" onClick={onClose}><Icon name="close" size={18} /></button>
        </header>
        <div className="sheet__body">
          <PhotoPicker p={p} set={set} />
          <div className="form__row">
            <label className="field"><span className="field__label">Nombre</span><input className="input" value={p.name} onChange={(e) => set('name', e.target.value)} aria-invalid={tried && !!errs.name} />{tried && errs.name ? <span className="field__error">{errs.name}</span> : null}</label>
            <label className="field"><span className="field__label">Marca</span><input className="input" value={p.brand} onChange={(e) => set('brand', e.target.value)} aria-invalid={tried && !!errs.brand} />{tried && errs.brand ? <span className="field__error">{errs.brand}</span> : null}</label>
          </div>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Categoría</span>
              <select className="input" value={p.category} onChange={(e) => set('category', e.target.value as Category)}>
                {CATEGORIES.map((c) => <option key={c.slug}>{c.name}</option>)}
              </select>
            </label>
            <label className="field"><span className="field__label">Subcategoría (opcional)</span><input className="input" value={p.sub ?? ''} onChange={(e) => set('sub', e.target.value || undefined)} placeholder="Ej.: Scooters eléctricos" /></label>
          </div>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Precio interno en US$ (no se muestra en la web)</span>
              <input className="input" type="number" min={0} step="0.01" inputMode="decimal" value={p.price ?? ''} onChange={(e) => set('price', e.target.value === '' ? null : Number(e.target.value))} placeholder="Opcional, para tus cotizaciones" />
            </label>
            <label className="field">
              <span className="field__label">Pedido mínimo acumulado (US$)</span>
              <input className="input" type="number" min={0} step="1" value={p.minOrder ?? ''} onChange={(e) => set('minOrder', e.target.value === '' ? undefined : Number(e.target.value))} placeholder="Vacío = sin mínimo" />
            </label>
            <label className="field"><span className="field__label">Inventario</span><input className="input" type="number" min={0} value={p.stock ?? ''} onChange={(e) => set('stock', e.target.value === '' ? undefined : Number(e.target.value))} /></label>
          </div>
          <div className="form__row">
            <label className="field">
              <span className="field__label">Estado</span>
              <select className="input" value={p.condition} onChange={(e) => set('condition', e.target.value as Product['condition'])}><option>Nuevo</option><option>Usado</option></select>
            </label>
            <label className="field"><span className="field__label">Alquiler por día US$ (plantas)</span><input className="input" type="number" min={0} value={p.rentPerDay ?? ''} onChange={(e) => set('rentPerDay', e.target.value === '' ? null : Number(e.target.value))} /></label>
          </div>
          <label className="field"><span className="field__label">Frase destacada</span><input className="input" value={p.highlight} onChange={(e) => set('highlight', e.target.value)} placeholder="Ej.: 300 cc, 25 HP" /></label>
          <label className="field"><span className="field__label">Descripción</span><textarea className="input" value={p.description} onChange={(e) => set('description', e.target.value)} /></label>

          <fieldset className="ed-list">
            <legend className="field__label">Ficha técnica</legend>
            {specs.map((s, i) => (
              <div className="ed-list__row" key={i}>
                <input className="input" placeholder="Dato (ej.: Cilindraje)" value={s.k} onChange={(e) => setSpecs((x) => x.map((y, j) => (j === i ? { ...y, k: e.target.value } : y)))} aria-label="Dato" />
                <input className="input" placeholder="Valor (ej.: 300 cc)" value={s.v} onChange={(e) => setSpecs((x) => x.map((y, j) => (j === i ? { ...y, v: e.target.value } : y)))} aria-label="Valor" />
                <button type="button" className="iconbtn" aria-label="Quitar dato" onClick={() => setSpecs((x) => x.filter((_, j) => j !== i))}><Icon name="minus" size={16} /></button>
              </div>
            ))}
            <button type="button" className="btn btn--line btn--sm" onClick={() => setSpecs((x) => [...x, { k: '', v: '' }])}><Icon name="plus" size={16} /> Agregar dato</button>
          </fieldset>

          <fieldset className="ed-list">
            <legend className="field__label">Medidas o versiones (opcional)</legend>
            {variants.map((v, i) => (
              <div className="ed-list__row ed-list__row--3" key={i}>
                <input className="input" placeholder="Código" value={v.code} onChange={(e) => setVariants((x) => x.map((y, j) => (j === i ? { ...y, code: e.target.value } : y)))} aria-label="Código" />
                <input className="input" placeholder="Medida" value={v.size} onChange={(e) => setVariants((x) => x.map((y, j) => (j === i ? { ...y, size: e.target.value } : y)))} aria-label="Medida" />
                <input className="input" type="number" min={0} step="0.01" placeholder="US$" value={v.price ?? ''} onChange={(e) => setVariants((x) => x.map((y, j) => (j === i ? { ...y, price: e.target.value === '' ? null : Number(e.target.value) } : y)))} aria-label="Precio" />
                <button type="button" className="iconbtn" aria-label="Quitar medida" onClick={() => setVariants((x) => x.filter((_, j) => j !== i))}><Icon name="minus" size={16} /></button>
              </div>
            ))}
            <button type="button" className="btn btn--line btn--sm" onClick={() => setVariants((x) => [...x, { code: '', size: '', price: null }])}><Icon name="plus" size={16} /> Agregar medida</button>
          </fieldset>

          <div className="ed-checks">
            <label className="check"><input type="checkbox" checked={!p.hidden} onChange={(e) => set('hidden', !e.target.checked)} /> <span>Visible en la web</span></label>
            <label className="check"><input type="checkbox" checked={!!p.featured} onChange={(e) => set('featured', e.target.checked)} /> <span>Destacado (sale primero en el catálogo)</span></label>
          </div>
        </div>
        <footer className="sheet__foot">
          <button type="button" className="btn btn--line" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn">{isNew ? 'Publicar producto' : 'Guardar cambios'}</button>
        </footer>
      </form>
    </div>
  )
}

/* ------------------------------------------------------------------ pedidos */


function Orders() {
  const invoices = useInvoices()
  const { setOrderStatus, statusOf } = useStore()
  const [tab, setTab] = useState<'Todos' | Invoice['kind']>('Todos')
  const [open, setOpen] = useState<Invoice | null>(null)
  const list = invoices.filter((i) => tab === 'Todos' || i.kind === tab)
  return (
    <>
      <Head title="Solicitudes" lead="Solicitudes enviadas desde la web. El pago se acuerda con el cliente fuera de la web." />
      <div className="seg" role="group" aria-label="Tipo" style={{ marginBottom: 18 }}>
        {(['Todos', 'Factura', 'Cotización'] as const).map((t) => (
          <button key={t} className="seg__opt seg__opt--sm" aria-pressed={tab === t} onClick={() => setTab(t)}>{t === 'Todos' ? 'Todos' : t === 'Factura' ? 'Solicitudes' : 'Cotizaciones anteriores'}</button>
        ))}
      </div>
      <div className="card card--flush">
        {list.length ? (
          <div className="scrollx">
            <table className="ptable">
              <thead><tr><th>Documento</th><th>Cliente</th><th>Fecha</th><th>Entrega</th><th>Total</th><th>Estado</th></tr></thead>
              <tbody>
                {list.map((i) => (
                  <tr key={i.number}>
                    <td><button className="linkbtn" onClick={() => setOpen(i)}>{i.number}</button><small className="muted" style={{ display: 'block' }}>{docName(i.kind)}</small></td>
                    <td><strong>{i.customer.name}</strong><small className="muted" style={{ display: 'block' }}>{i.customer.phone}</small></td>
                    <td>{i.date}</td>
                    <td>{i.delivery?.mode ?? '—'}</td>
                    <td className="num">{money(i.total)}{i.pending ? <small className="muted" style={{ display: 'block' }}>+ {i.pending} por cotizar</small> : null}</td>
                    <td>
                      {i.kind === 'Factura' ? (
                        <select className="input input--sm" aria-label={`Estado de ${i.number}`} value={statusOf(i.number)} onChange={(e) => setOrderStatus(i.number, e.target.value as OrderStatus)}>
                          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      ) : (
                        <a className="btn btn--line btn--sm" href={`https://wa.me/${i.customer.phone.replace(/\D/g, '').replace(/^0/, '58')}?text=${encodeURIComponent(`Hola ${i.customer.name}, te escribimos de ARIA por tu cotización ${i.number}.`)}`} target="_blank" rel="noreferrer">Responder</a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted" style={{ padding: 24 }}>Todavía no hay documentos. Prueba haciendo una compra o una cotización desde la web.</p>
        )}
      </div>
      {open ? (
        <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="od-t">
          <button className="sheet__scrim" aria-label="Cerrar" onClick={() => setOpen(null)} />
          <div className="sheet__panel">
            <header className="sheet__head"><h2 id="od-t">{docName(open.kind)} {open.number}</h2><button className="iconbtn" aria-label="Cerrar" onClick={() => setOpen(null)}><Icon name="close" size={18} /></button></header>
            <div className="sheet__body">
              <p><strong>{open.customer.name}</strong><br />{open.customer.doc}<br />{open.customer.email}<br />{open.customer.phone}</p>
              {open.delivery ? (
                <p>
                  <strong>{open.delivery.mode}</strong>
                  {open.delivery.address ? <><br />{open.delivery.address}, {open.delivery.city}, {open.delivery.state}</> : null}
                  {open.delivery.notes ? <><br /><span className="muted">Nota: {open.delivery.notes}</span></> : null}
                </p>
              ) : null}
              {open.kind === 'Factura' ? (
                <>
                  <label className="field">
                    <span className="field__label">Estado del pedido</span>
                    <select className="input" value={statusOf(open.number)} onChange={(e) => setOrderStatus(open.number, e.target.value as OrderStatus)}>
                      {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <span className="field__hint">El cliente ve cada cambio en “Seguir mi solicitud”.</span>
                  </label>
                  <Timeline inv={open} />
                </>
              ) : null}
              <table className="spec">
                <tbody>
                  {open.lines.map((l) => <tr key={l.name}><th scope="row">{l.qty} × {l.name}</th><td className="num">{l.price !== null ? money(l.price * l.qty) : 'Por cotizar'}</td></tr>)}
                </tbody>
              </table>
              <div className="totals">
                <div><span>Subtotal</span><span>{money(open.subtotal)}</span></div>
                <div><span>IVA 16 %</span><span>{money(open.tax)}</span></div>
                <div className="totals__grand"><span>Total</span><span>{money(open.total)}</span></div>
              </div>
              <div className="ally__act">
                <a className="btn btn--sm" href={waLink(open.customer.phone, WA_BY_STATUS[statusOf(open.number)]?.(open.customer.name.split(' ')[0], open.number) ?? `Hola ${open.customer.name}, te escribimos de ARIA por tu solicitud ${open.number}.`)} target="_blank" rel="noreferrer"><Icon name="chat" size={16} /> Escribir</a>
                <Link className="btn btn--line btn--sm" to={`/recibo/${open.number}`} target="_blank">Abrir el documento</Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

/* ------------------------------------------------------------------ clientes */

const waLink = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '58')}?text=${encodeURIComponent(text)}`

type Customer = {
  doc: string
  name: string
  phone: string
  email: string
  place: string
  orders: Invoice[]
  spent: number
  last: string
}

function useCustomers(): Customer[] {
  const invoices = useInvoices()
  const accounts = useAccounts()
  const { statusOf } = useStore()
  return useMemo(() => {
    const map = new Map<string, Customer>()
    // invoices viene del más reciente al más antiguo: el primero que aparece trae los datos al día
    for (const i of invoices) {
      const doc = i.customer.doc.toUpperCase()
      let c = map.get(doc)
      if (!c) {
        c = { doc, name: i.customer.name, phone: i.customer.phone, email: i.customer.email, place: i.delivery?.city ? `${i.delivery.city}, ${i.delivery.state}` : '', orders: [], spent: 0, last: i.date }
        map.set(doc, c)
      }
      if (!c.place && i.delivery?.city) c.place = `${i.delivery.city}, ${i.delivery.state}`
      c.orders.push(i)
      if (i.kind === 'Factura' && statusOf(i.number) !== 'Cancelado') c.spent += i.total
    }
    // Cuentas registradas (aunque todavía no hayan enviado una solicitud)
    for (const a of accounts) {
      const doc = (a.doc || a.email).toUpperCase()
      if (!map.has(doc) && ![...map.values()].some((c) => c.email.toLowerCase() === a.email.toLowerCase()))
        map.set(doc, { doc: a.doc || '—', name: a.name, phone: a.phone, email: a.email, place: '', orders: [], spent: 0, last: a.created ?? '' })
    }
    return [...map.values()]
  }, [invoices, statusOf, accounts])
}

type Account = { name: string; email: string; phone: string; doc: string; created?: string }
/** Clientes con cuenta: de Supabase (tabla profiles) o, en modo demostración, de este navegador */
function useAccounts(): Account[] {
  const [list, setList] = useState<Account[]>([])
  useEffect(() => {
    if (db) {
      void db.from('profiles').select('name,email,phone,doc,created_at').order('created_at', { ascending: false }).then(({ data }) =>
        setList(((data ?? []) as (Account & { created_at: string })[]).map((x) => ({ ...x, created: new Date(x.created_at).toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' }) }))))
    } else {
      try { setList(JSON.parse(localStorage.getItem('aria:accounts:v1') ?? '[]')) } catch { setList([]) }
    }
  }, [])
  return list
}

function toCsv(rows: Customer[]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const head = ['Nombre', 'Cédula/RIF', 'Teléfono', 'Correo', 'Ubicación', 'Pedidos', 'Cotizaciones', 'Total comprado (US$)', 'Última actividad']
  const body = rows.map((c) => [c.name, c.doc, c.phone, c.email, c.place, c.orders.filter((o) => o.kind === 'Factura').length, c.orders.filter((o) => o.kind === 'Cotización').length, c.spent.toFixed(2), c.last].map(esc).join(','))
  return '\ufeff' + [head.map(esc).join(','), ...body].join('\n')
}

function Customers() {
  const all = useCustomers()
  const { data, setCustomerNote, setLeadStatus, statusOf } = useStore()
  const [tab, setTab] = useState<'Compradores' | 'Empresas'>('Compradores')
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q.trim().toLowerCase())
  const [open, setOpen] = useState<Customer | null>(null)
  const list = all.filter((c) => !dq || `${c.name} ${c.doc} ${c.phone} ${c.email}`.toLowerCase().includes(dq))

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(list)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `clientes-aria-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <Head title="Clientes" lead="Aparecen solos al crear su cuenta en la web o al enviar una solicitud.">
        {tab === 'Compradores' && list.length ? <button className="btn btn--line btn--sm" onClick={download}><Icon name="download" size={16} /> Exportar a Excel (CSV)</button> : null}
      </Head>
      <div className="seg" role="group" aria-label="Tipo de cliente" style={{ marginBottom: 18 }}>
        {(['Compradores', 'Empresas'] as const).map((t) => (
          <button key={t} className="seg__opt seg__opt--sm" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t} <span className="muted">{t === 'Compradores' ? all.length : data.leads.length}</span>
          </button>
        ))}
      </div>

      {tab === 'Compradores' ? (
        <>
          <label className="cat__search" style={{ marginBottom: 16, maxWidth: 420 }}>
            <Icon name="search" size={18} />
            <input className="input" type="search" placeholder="Buscar por nombre, cédula, teléfono o correo" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="card card--flush">
            {list.length ? (
              <div className="scrollx">
                <table className="ptable">
                  <thead><tr><th>Cliente</th><th>Contacto</th><th>Pedidos</th><th>Total comprado</th><th>Última actividad</th></tr></thead>
                  <tbody>
                    {list.map((c) => (
                      <tr key={c.doc}>
                        <td><button className="linkbtn" onClick={() => setOpen(c)}>{c.name}</button><small className="muted" style={{ display: 'block' }}>{c.doc}{c.place ? ` · ${c.place}` : ''}</small></td>
                        <td>{c.phone}<small className="muted" style={{ display: 'block' }}>{c.email}</small></td>
                        <td>{c.orders.filter((o) => o.kind === 'Factura').length}<small className="muted" style={{ display: 'block' }}>{c.orders.filter((o) => o.kind === 'Cotización').length} cotizaciones</small></td>
                        <td className="num">{money(c.spent)}</td>
                        <td>{c.last}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted" style={{ padding: 24 }}>{all.length ? 'Ningún cliente coincide con la búsqueda.' : 'Aún no hay clientes. Aparecen aquí con su primera compra o cotización.'}</p>
            )}
          </div>
        </>
      ) : data.leads.length ? (
        <div className="allies-list">
          {data.leads.map((l: Lead) => (
            <article className="card ally" key={l.id}>
              <div className="ally__top">
                <div>
                  <h2 className="card__t">{l.company}</h2>
                  <p className="muted">{l.need}{l.volume ? `, ${l.volume}` : ''}. RIF {l.rif || '—'} · {l.date}</p>
                </div>
                <StatusPill s={l.status} />
              </div>
              <p><strong>{l.contact}</strong>, {l.email}, {l.phone}</p>
              {l.message ? <p className="ally__msg">“{l.message}”</p> : null}
              <div className="ally__act">
                <a className="btn btn--sm" href={waLink(l.phone, `Hola ${l.contact}, te escribimos de ARIA por la solicitud de ${l.company}.`)} target="_blank" rel="noreferrer" onClick={() => l.status === 'Nueva' && setLeadStatus(l.id, 'Contactada')}><Icon name="chat" size={16} /> Escribir</a>
                <button className="btn btn--line btn--sm" disabled={l.status === 'Cerrada'} onClick={() => setLeadStatus(l.id, 'Cerrada')}>Marcar como cerrada</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card"><p className="muted">Aún no hay solicitudes de empresas. Llegan desde la página Empresas y flotas.</p></div>
      )}

      {open ? (
        <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="cu-t">
          <button className="sheet__scrim" aria-label="Cerrar" onClick={() => setOpen(null)} />
          <div className="sheet__panel">
            <header className="sheet__head"><h2 id="cu-t">{open.name}</h2><button className="iconbtn" aria-label="Cerrar" onClick={() => setOpen(null)}><Icon name="close" size={18} /></button></header>
            <div className="sheet__body">
              <p>{open.doc}<br />{open.phone}<br />{open.email}{open.place ? <><br />{open.place}</> : null}</p>
              <div className="ally__act">
                <a className="btn btn--sm" href={waLink(open.phone, `Hola ${open.name}, te escribimos de ARIA.`)} target="_blank" rel="noreferrer"><Icon name="chat" size={16} /> WhatsApp</a>
                <a className="btn btn--line btn--sm" href={`mailto:${open.email}`}><Icon name="mail" size={16} /> Correo</a>
              </div>
              <h3 className="card__t">Historial</h3>
              <ul className="mini">
                {open.orders.map((o) => (
                  <li key={o.number}>
                    <span><Link to={`/recibo/${o.number}`} target="_blank"><strong>{o.number}</strong></Link><small className="muted">{o.date} · {o.lines.length} productos</small></span>
                    <span className="num">{money(o.total)}</span>
                    <StatusPill s={o.kind === 'Factura' ? statusOf(o.number) : 'Cotización'} />
                  </li>
                ))}
              </ul>
              <label className="field">
                <span className="field__label">Notas internas</span>
                <textarea className="input" rows={4} defaultValue={data.customerNotes[open.doc] ?? ''} onBlur={(e) => setCustomerNote(open.doc, e.target.value)} placeholder="Preferencias, acuerdos, próximos pasos… Solo las ve el equipo." />
              </label>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

/* ------------------------------------------------------------------ aliados */

function Allies() {
  const { data, setAllyStatus } = useStore()
  return (
    <>
      <Head title="Aliados" lead="Solicitudes que llegan desde “Postúlate como aliado”." />
      {data.allies.length ? (
        <div className="allies-list">
          {data.allies.map((a: AllyRequest) => (
            <article className="card ally" key={a.id}>
              <div className="ally__top">
                <div>
                  <h2 className="card__t">{a.company}</h2>
                  <p className="muted">{a.type}, {a.city || 'sin ciudad'}. RIF {a.rif}</p>
                </div>
                <StatusPill s={a.status} />
              </div>
              <p><strong>{a.contact}</strong>, {a.email}, {a.phone}</p>
              <p className="muted">Le interesa: {a.interests.join(', ')}</p>
              {a.message ? <p className="ally__msg">“{a.message}”</p> : null}
              <div className="ally__act">
                <button className="btn btn--sm" disabled={a.status === 'Aprobada'} onClick={() => setAllyStatus(a.id, 'Aprobada')}>Aprobar</button>
                <button className="btn btn--line btn--sm" disabled={a.status === 'Rechazada'} onClick={() => setAllyStatus(a.id, 'Rechazada')}>Rechazar</button>
                <a className="btn btn--line btn--sm" href={`https://wa.me/${a.phone.replace(/\D/g, '').replace(/^0/, '58')}`} target="_blank" rel="noreferrer"><Icon name="chat" size={16} /> Escribir</a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card"><p className="muted">Aún no hay solicitudes. Llegan aquí cuando alguien llena el formulario de aliados en la web.</p></div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ contenido */

function Content() {
  const { site, setContent, resetAll } = useStore()
  const [f, setF] = useState(site)
  const [saved, setSaved] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const field = (k: keyof typeof f, label: string, area = false) => (
    <label className="field">
      <span className="field__label">{label}</span>
      {area ? (
        <textarea className="input" value={String(f[k])} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setSaved(false) }} />
      ) : (
        <input className="input" value={String(f[k])} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setSaved(false) }} />
      )}
    </label>
  )
  return (
    <>
      <Head title="Contenido" lead="Textos y datos de contacto que se muestran en la web." />
      <div className="adm-grid">
        <form className="card form" onSubmit={(e) => { e.preventDefault(); setContent(f); setSaved(true) }}>
          <h2 className="card__t">Portada</h2>
          {field('announcement', 'Frase pequeña sobre el título')}
          {field('heroTitle', 'Título principal (lo que va después de " | " sale en verde)')}
          {field('heroLead', 'Texto bajo el título', true)}
          <h2 className="card__t" style={{ marginTop: 8 }}>Contacto</h2>
          <div className="form__row">{field('phone', 'Teléfono')}{field('whatsapp', 'WhatsApp (solo números, con 58)')}</div>
          <div className="form__row">{field('email', 'Correo')}{field('instagram', 'Instagram (enlace)')}</div>
          {field('address', 'Dirección')}
          {field('hours', 'Horario')}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn" type="submit">Guardar y publicar</button>
            {saved ? <span className="field__hint" role="status"><Icon name="check" size={16} /> Publicado en la web.</span> : null}
          </div>
        </form>
        <section className="card">
          <h2 className="card__t">Vista previa de la portada</h2>
          <div className="preview">
            <span className="tag">{f.announcement}</span>
            <p className="preview__t display">{f.heroTitle.split(' | ')[0]} <span style={{ color: 'var(--green)' }}>{f.heroTitle.split(' | ')[1] ?? ''}</span></p>
            <p className="muted">{f.heroLead}</p>
          </div>
          <hr className="rule" style={{ margin: '24px 0' }} />
          <h2 className="card__t">Restablecer</h2>
          <p className="muted" style={{ margin: '6px 0 14px' }}>Borra los productos cargados, las ediciones, los estados de pedidos, las solicitudes de aliados y los textos, y vuelve al catálogo original.</p>
          {confirm ? (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn--danger btn--sm" onClick={() => { resetAll(); setConfirm(false); setF(site) }}>Sí, borrar todo</button>
              <button className="btn btn--line btn--sm" onClick={() => setConfirm(false)}>Cancelar</button>
            </div>
          ) : (
            <button className="btn btn--line btn--sm" onClick={() => setConfirm(true)}>Restablecer todo</button>
          )}
        </section>
      </div>
    </>
  )
}
