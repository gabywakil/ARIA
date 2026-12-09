import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { CATEGORIES, imageSrc } from '../data/products'
import { db } from '../lib/db'
import { useStore } from '../state/store'
import './pages.css'

const BENEFITS: { icon: IconName; t: string; d: string }[] = [
  { icon: 'tag', t: 'Condiciones especiales', d: 'Precios y condiciones según tu volumen de compra.' },
  { icon: 'users', t: 'Asesor dedicado', d: 'Una persona de ARIA atiende tus pedidos y cotizaciones.' },
  { icon: 'truck', t: 'Despacho prioritario', d: 'Tus pedidos salen primero, a cualquier parte del país.' },
  { icon: 'grid', t: 'Todo en tu panel', d: 'Entras con tu correo y ves el estado de tus pedidos.' },
]
const STEPS = [
  { t: 'Postúlate en línea', d: 'Completa el formulario con los datos de tu empresa y crea tu clave.' },
  { t: 'Revisamos tus datos', d: 'Verificamos el RIF y un asesor te contacta por WhatsApp.' },
  { t: 'Te aprobamos', d: 'Recibes la confirmación y tu cuenta de aliado queda activa.' },
  { t: 'Compras como aliado', d: 'Entras a tu panel, pides y sigues tus pedidos en un solo lugar.' },
]
const REQS = ['Tener RIF vigente (empresa o firma personal)', 'Comprar de forma frecuente o por volumen', 'Correo y WhatsApp de contacto', 'Estar en Venezuela (despachamos a todo el país)']
const TYPES = ['Taller mecánico', 'Constructora u obra', 'Comercio o tienda', 'Flota o empresa de reparto', 'Otro']

type F = { company: string; rif: string; type: string; contact: string; email: string; phone: string; city: string; message: string; accept: boolean; pass: string }
const EMPTY: F = { company: '', rif: '', type: '', contact: '', email: '', phone: '', city: '', message: '', accept: false, pass: '' }

function check(f: F, interests: Set<string>) {
  const e: Partial<Record<keyof F | 'interests', string>> = {}
  if (f.company.trim().length < 2) e.company = 'Escribe el nombre de tu empresa o negocio.'
  if (!/^[JGVEP]-?\d{6,9}(-?\d)?$/i.test(f.rif.trim())) e.rif = 'Usa el formato J-12345678-9.'
  if (!f.type) e.type = 'Elige el tipo de negocio.'
  if (f.contact.trim().length < 3) e.contact = 'Escribe el nombre de la persona de contacto.'
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Revisa el correo.'
  if (f.phone.replace(/\D/g, '').length < 10) e.phone = 'Escribe un teléfono con código de área.'
  if (!interests.size) e.interests = 'Elige al menos una línea de producto.'
  if (db && f.pass.length < 8) e.pass = 'Tu clave debe tener al menos 8 caracteres.'
  if (!f.accept) e.accept = 'Necesitamos tu autorización para revisar la solicitud.'
  return e
}

export default function Allies() {
  const [f, setF] = useState<F>(EMPTY)
  const [interests, setInterests] = useState<Set<string>>(() => new Set())
  const [tried, setTried] = useState(false)
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set())
  const blur = (k: string) => () => setTouched((t) => new Set(t).add(k))
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const { addAlly } = useStore()
  const errors = check(f, interests)
  const err = (k: keyof typeof errors) => (tried || touched.has(k) ? errors[k] : undefined)
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((x) => ({ ...x, [k]: v }))

  const text = (k: keyof F, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span className="field__label">{label}</span>
      <input className="input" value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} onBlur={blur(k)} aria-invalid={err(k) ? true : undefined} {...props} />
      {err(k) ? <span className="field__error">{err(k)}</span> : null}
    </label>
  )

  return (
    <>
      <section className="ahero">
        <img className="ahero__bg" src={imageSrc('terralord')} alt="" />
        <div className="wrap ahero__in">
          <p className="phead__pill">Para empresas, comercios y flotas</p>
          <h1 className="ahero__t">¿Quieres ser aliado ARIA?<br /><span>Postúlate aquí.</span></h1>
          <p className="ahero__lead">Te explicamos paso a paso cómo postularte, qué revisamos y cómo empiezas a comprar como aliado.</p>
          <div className="ahero__act">
            <a className="btn" href="#postular">Comenzar postulación</a>
            <Link className="btn btn--line" to="/aliados/entrar">Entrar como aliado</Link>
          </div>
        </div>
      </section>

      <section className="sec wrap">
        <div className="sec__head"><h2 className="sec__title" style={{ textAlign: 'center' }}>¿Por qué ser aliado?</h2><p className="sec__lead">Talleres, constructoras, comercios y flotas ya compran con ARIA sin perder tiempo.</p></div>
        <ul className="tvalues">
          {BENEFITS.map((b) => <li key={b.t} className="box"><span className="tico"><Icon name={b.icon} size={20} /></span><h3>{b.t}</h3><p>{b.d}</p></li>)}
        </ul>
      </section>

      <section className="sec wrap">
        <div className="sec__head"><h2 className="sec__title" style={{ textAlign: 'center' }}>Así es el proceso.</h2><p className="sec__lead">Cuatro pasos claros. Es gratis y toma pocos minutos.</p></div>
        <ol className="tsteps4">
          {STEPS.map((x, i) => <li key={x.t} className="box"><span className="steps6__n">{String(i + 1).padStart(2, '0')}</span><h3>{x.t}</h3><p>{x.d}</p></li>)}
        </ol>
      </section>

      <section className="sec wrap">
        <div className="tmv">
          <article className="box">
            <p className="phead__pill phead__pill--light">Requisitos</p>
            <h2>¿Qué necesito para postularme?</h2>
            <ul className="treqs">{REQS.map((r) => <li key={r}><Icon name="check" size={18} />{r}</li>)}</ul>
          </article>
          <article className="box">
            <p className="phead__pill phead__pill--light">Líneas disponibles</p>
            <h2>¿Qué puedes comprar?</h2>
            <div className="tpills-s">{CATEGORIES.map((c) => <span key={c.slug}>{c.name}</span>)}</div>
          </article>
        </div>
      </section>

      <section className="sec wrap" id="postular" style={{ scrollMarginTop: 90 }}>
        <div className="sec__head"><h2 className="sec__title" style={{ textAlign: 'center' }}>¿Listo para postularte?</h2><p className="sec__lead">La postulación es gratis. Te respondemos en menos de 24 horas hábiles.</p></div>
        <div style={{ maxWidth: 720, marginInline: 'auto' }}>
          <div className="box">
            {done ? (
              <div className="success">
                <span className="success__mark"><Icon name="check" size={28} /></span>
                <h2 className="sec__title" style={{ fontSize: 'var(--fs-2xl)' }}>Solicitud enviada</h2>
                <p className="muted">Gracias, {f.contact.split(' ')[0]}. Revisamos los datos de {f.company} y te escribimos a {f.email} en menos de 24 horas hábiles.</p>
                <Link className="btn" to="/aliados/panel">Ir a mi panel de aliado</Link>
              </div>
            ) : (
              <form
                className="form"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  setTried(true)
                  if (Object.keys(errors).length) return
                  // La solicitud llega al panel admin, sección Aliados; con Supabase también se crea la cuenta del aliado
                  const payload = { company: f.company, rif: f.rif, type: f.type, contact: f.contact, email: f.email.trim(), phone: f.phone, city: f.city, interests: [...interests], message: f.message }
                  if (db) {
                    setBusy(true); setFail('')
                    void db.auth.signUp({ email: f.email.trim(), password: f.pass }).then(({ data, error }) => {
                      setBusy(false)
                      if (error) return setFail(/registered|exists/i.test(error.message) ? 'Ese correo ya tiene una cuenta. Entra como aliado o usa otro correo.' : 'No pudimos crear tu cuenta. Intenta de nuevo.')
                      addAlly({ ...payload, userId: data.user?.id })
                      setDone(true)
                    })
                  } else {
                    addAlly(payload)
                    setDone(true)
                  }
                }}
              >
                <h2 className="pdp__h">Postúlate como aliado</h2>
                {text('company', 'Empresa o negocio', { autoComplete: 'organization' })}
                <div className="form__row">
                  {text('rif', 'RIF', { placeholder: 'J-12345678-9' })}
                  <label className="field">
                    <span className="field__label">Tipo de negocio</span>
                    <select className="input" value={f.type} onChange={(e) => set('type', e.target.value)} onBlur={blur('type')} aria-invalid={err('type') ? true : undefined}>
                      <option value="">Elige una opción</option>
                      {TYPES.map((t) => <option key={t}>{t}</option>)}
                    </select>
                    {err('type') ? <span className="field__error">{err('type')}</span> : null}
                  </label>
                </div>
                {text('contact', 'Persona de contacto', { autoComplete: 'name' })}
                <div className="form__row">
                  {text('email', 'Correo', { type: 'email', autoComplete: 'email' })}
                  {text('phone', 'Teléfono', { type: 'tel', autoComplete: 'tel' })}
                </div>
                {text('city', 'Ciudad', { autoComplete: 'address-level2' })}
                {db ? text('pass', 'Crea una clave para tu panel de aliado', { type: 'password', autoComplete: 'new-password', placeholder: 'Mínimo 8 caracteres' }) : null}
                <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="field__label" style={{ marginBottom: 6 }}>¿Qué líneas te interesan?</legend>
                  <div className="interest">
                    {CATEGORIES.map((c) => (
                      <button
                        type="button"
                        key={c.slug}
                        className="seg__opt"
                        aria-pressed={interests.has(c.name)}
                        onClick={() =>
                          setInterests((prev) => {
                            const n = new Set(prev)
                            if (n.has(c.name)) n.delete(c.name)
                            else n.add(c.name)
                            return n
                          })
                        }
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                  {err('interests') ? <span className="field__error">{err('interests')}</span> : null}
                </fieldset>
                <label className="field">
                  <span className="field__label">¿Qué necesitas? (opcional)</span>
                  <textarea className="input" value={f.message} onChange={(e) => set('message', e.target.value)} placeholder="Volumen mensual estimado, productos, plazos…" />
                </label>
                <label className="check">
                  <input type="checkbox" checked={f.accept} onChange={(e) => set('accept', e.target.checked)} />
                  <span>Autorizo a ARIA a verificar los datos de mi empresa para evaluar la solicitud.</span>
                </label>
                {err('accept') ? <span className="field__error">{err('accept')}</span> : null}
                {fail ? <p className="field__error" role="alert">{fail}</p> : null}
                <button className="btn btn--block" type="submit" disabled={busy}>{busy ? 'Enviando…' : 'Enviar solicitud'}</button>
              </form>
            )}
          </div>
        </div>
        <p className="muted" style={{ textAlign: 'center', marginTop: 18 }}>¿Ya eres aliado? <Link className="link" to="/aliados/entrar">Entra a tu panel</Link></p>
      </section>
    </>
  )
}
