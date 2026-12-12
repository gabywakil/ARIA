import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { imageSrc } from '../data/products'
import { useAuth } from '../state/auth'
import './pages.css'

type Reg = { name: string; doc: string; phone: string; email: string; password: string; confirm: string; accept: boolean }
const EMPTY: Reg = { name: '', doc: '', phone: '', email: '', password: '', confirm: '', accept: false }

function strength(p: string) {
  let s = 0
  if (p.length >= 8) s++
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++
  if (/\d/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++
  return s
}
const LEVEL = ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Excelente']

function check(f: Reg) {
  const e: Partial<Record<keyof Reg, string>> = {}
  if (f.name.trim().split(/\s+/).filter(Boolean).length < 2) e.name = 'Escribe tu nombre y apellido (o el de tu empresa).'
  if (!/^[VEJGP]-?\d{6,9}(-?\d)?$/i.test(f.doc.trim())) e.doc = 'Usa el formato V-12345678 o J-12345678-9.'
  if (f.phone.replace(/\D/g, '').length < 10) e.phone = 'Escribe un teléfono con código de área, por ejemplo 0414 123 4567.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Revisa el correo.'
  if (f.password.length < 8 || !/\d/.test(f.password) || !/[A-Za-z]/.test(f.password)) e.password = 'Mínimo 8 caracteres, con letras y números.'
  if (f.confirm !== f.password) e.confirm = 'Las contraseñas no coinciden.'
  if (!f.accept) e.accept = 'Necesitas aceptar los términos para crear tu cuenta.'
  return e
}

/** Iniciar sesión o crear cuenta: se pide antes de cotizar o hacer un pedido */
export default function AccountLogin() {
  const [params] = useSearchParams()
  const next = params.get('next') || '/cuenta'
  const [tab, setTab] = useState<'in' | 'up'>(params.get('modo') === 'registro' ? 'up' : 'in')
  const { user, signIn, signUp, resetPassword } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [f, setF] = useState<Reg>(EMPTY)
  const [tried, setTried] = useState(false)
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set())
  const [msg, setMsg] = useState<{ t: 'err' | 'ok'; s: string } | null>(null)
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={next} replace />

  const errs = check(f)
  const err = (k: keyof Reg) => (tried || touched.has(k) ? errs[k] : undefined)
  const set = <K extends keyof Reg>(k: K, v: Reg[K]) => setF((x) => ({ ...x, [k]: v }))
  const field = (k: keyof Reg, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <label className="field">
      <span className="field__label">{label}</span>
      <input className="input" value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} onBlur={() => setTouched((t) => new Set(t).add(k))} aria-invalid={err(k) ? true : undefined} {...props} />
      {err(k) ? <span className="field__error">{err(k)}</span> : hint ? <span className="field__hint">{hint}</span> : null}
    </label>
  )
  const st = strength(f.password)

  return (
    <section className="alog alog--acc">
      <div className="alog__form">
        <p className="phead__pill phead__pill--light">{next.startsWith('/pedido') ? 'Un paso antes de cotizar' : 'Tu cuenta ARIA'}</p>
        <h1>{tab === 'in' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}</h1>
        <p className="muted">{tab === 'in' ? 'Entra para cotizar, pedir y seguir tus compras.' : 'Te toma un minuto. Así guardamos tus datos y tus pedidos en un solo lugar.'}</p>
        <div className="seg acc__tabs" role="tablist">
          <button role="tab" className="seg__opt" aria-pressed={tab === 'in'} onClick={() => { setTab('in'); setMsg(null) }}>Iniciar sesión</button>
          <button role="tab" className="seg__opt" aria-pressed={tab === 'up'} onClick={() => { setTab('up'); setMsg(null) }}>Crear cuenta</button>
        </div>

        {tab === 'in' ? (
          <form className="form" onSubmit={async (e) => {
            e.preventDefault()
            if (!email.trim() || !pass) return setMsg({ t: 'err', s: 'Escribe tu correo y tu contraseña.' })
            setBusy(true); setMsg(null)
            const r = await signIn(email, pass)
            setBusy(false)
            if (r) setMsg({ t: 'err', s: r }); else nav(next, { replace: true })
          }}>
            <label className="field"><span className="field__label">Correo</span><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="field">
              <span className="field__label">Contraseña</span>
              <span className="pass"><input className="input" type={show ? 'text' : 'password'} autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /><button type="button" className="pass__eye" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow((s) => !s)}><Icon name="eye" size={18} /></button></span>
            </label>
            <button type="button" className="linkbtn" style={{ justifySelf: 'end', fontSize: 13 }} onClick={async () => {
              if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setMsg({ t: 'err', s: 'Escribe tu correo arriba y vuelve a tocar aquí.' })
              const r = await resetPassword(email)
              setMsg(r ? { t: 'err', s: r } : { t: 'ok', s: 'Te enviamos un correo para crear una contraseña nueva.' })
            }}>¿Olvidaste tu contraseña?</button>
            {msg ? <p className={msg.t === 'err' ? 'field__error' : 'field__hint'} role="alert">{msg.s}</p> : null}
            <button className="btn btn--block" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Iniciar sesión'}</button>
            <p className="muted" style={{ fontSize: 14, textAlign: 'center' }}>¿Primera vez en ARIA? <button type="button" className="linkbtn" onClick={() => setTab('up')}>Crea tu cuenta</button></p>
          </form>
        ) : (
          <form className="form" noValidate onSubmit={async (e) => {
            e.preventDefault()
            setTried(true)
            if (Object.keys(errs).length) return
            setBusy(true); setMsg(null)
            const r = await signUp({ name: f.name, doc: f.doc, phone: f.phone, email: f.email, password: f.password })
            setBusy(false)
            if (r === 'confirm') setMsg({ t: 'ok', s: `Te enviamos un correo a ${f.email}. Abre el enlace para activar tu cuenta y luego inicia sesión.` })
            else if (r) setMsg({ t: 'err', s: r })
            else nav(next, { replace: true })
          }}>
            {field('name', 'Nombre y apellido', { autoComplete: 'name' })}
            <div className="form__row">
              {field('doc', 'Cédula o RIF', { placeholder: 'V-12345678' })}
              {field('phone', 'Teléfono / WhatsApp', { type: 'tel', autoComplete: 'tel', placeholder: '0414 123 4567' })}
            </div>
            {field('email', 'Correo', { type: 'email', autoComplete: 'email' }, 'Aquí te llegan tus recibos y cotizaciones.')}
            <label className="field">
              <span className="field__label">Contraseña</span>
              <span className="pass"><input className="input" type={show ? 'text' : 'password'} autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} onBlur={() => setTouched((t) => new Set(t).add('password'))} aria-invalid={err('password') ? true : undefined} /><button type="button" className="pass__eye" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow((s) => !s)}><Icon name="eye" size={18} /></button></span>
              {f.password ? <span className="pass__meter" data-l={st}><i /><i /><i /><i /><b>{LEVEL[st]}</b></span> : null}
              {err('password') ? <span className="field__error">{err('password')}</span> : null}
            </label>
            {field('confirm', 'Repite la contraseña', { type: show ? 'text' : 'password', autoComplete: 'new-password' })}
            <label className="check">
              <input type="checkbox" checked={f.accept} onChange={(e) => set('accept', e.target.checked)} />
              <span>Acepto los <Link className="link" to="/legal/terminos" target="_blank">términos</Link> y la <Link className="link" to="/legal/privacidad" target="_blank">política de privacidad</Link>.</span>
            </label>
            {err('accept') ? <span className="field__error">{err('accept')}</span> : null}
            {msg ? <p className={msg.t === 'err' ? 'field__error' : 'field__hint'} role="alert">{msg.s}</p> : null}
            <button className="btn btn--block" type="submit" disabled={busy}>{busy ? 'Creando tu cuenta…' : 'Crear mi cuenta'}</button>
          </form>
        )}
        <p className="acc__trust"><Icon name="shield" size={16} /> Tus datos están protegidos. Solo los usa ARIA para atender tus pedidos; nunca los compartimos.</p>
      </div>
      <div className="alog__side">
        <img src={imageSrc('gac')} alt="" />
        <div>
          <p className="phead__pill">ARIA Inventory &amp; Mobility</p>
          <h2>Compra con confianza.</h2>
          <p>Procura y suministros con un asesor real detrás de cada pedido.</p>
          <ul>
            <li><Icon name="check" size={16} /> Cotiza y pide en minutos</li>
            <li><Icon name="check" size={16} /> Tus recibos y cotizaciones en tu cuenta</li>
            <li><Icon name="check" size={16} /> Sin pagos en la web: tu asesor coordina contigo</li>
          </ul>
        </div>
      </div>
    </section>
  )
}
