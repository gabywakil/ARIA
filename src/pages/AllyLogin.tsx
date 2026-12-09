import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { imageSrc } from '../data/products'
import { db } from '../lib/db'
import { useStore } from '../state/store'
import './pages.css'

export const ALLY_SESSION = 'aria:ally'

/** Entrar como aliado: formulario a la izquierda y panel oscuro a la derecha, como Tilín */
export default function AllyLogin() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const { data } = useStore()
  const nav = useNavigate()

  return (
    <section className="alog">
      <form
        className="alog__form"
        onSubmit={async (e) => {
          e.preventDefault()
          setErr('')
          if (db) {
            setBusy(true)
            const { error } = await db.auth.signInWithPassword({ email: email.trim(), password: pass })
            setBusy(false)
            if (error) return setErr('Correo o clave incorrectos.')
            nav('/aliados/panel')
          } else {
            // Modo demostración: entra con el correo con el que se postuló en este navegador
            if (!data.allies.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) return setErr('No encontramos una postulación con ese correo.')
            try { sessionStorage.setItem(ALLY_SESSION, email.trim().toLowerCase()) } catch { /* nada */ }
            nav('/aliados/panel')
          }
        }}
      >
        <p className="phead__pill phead__pill--light">Para aliados</p>
        <h1>Entrar como aliado</h1>
        <p className="muted">Revisa el estado de tu cuenta y de tus pedidos.</p>
        <label className="field"><span className="field__label">Correo electrónico</span><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        {db ? (
          <label className="field">
            <span className="field__label">Clave</span>
            <input className="input" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} required />
          </label>
        ) : null}
        {db ? (
          <button type="button" className="linkbtn" style={{ justifySelf: 'end', fontSize: 13 }} onClick={async () => {
            if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Escribe tu correo arriba y vuelve a tocar aquí.')
            await db!.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}${location.pathname}#/aliados/entrar` })
            setSent(true)
          }}>¿Olvidaste tu clave?</button>
        ) : null}
        {sent ? <p className="field__hint">Te enviamos un correo para crear una clave nueva.</p> : null}
        {err ? <p className="field__error" role="alert">{err}</p> : null}
        <button className="btn btn--block" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar a mi panel'}</button>
        <p className="muted" style={{ fontSize: 14 }}>¿Aún no eres aliado? <Link className="link" to="/aliados#postular">Postúlate aquí</Link></p>
      </form>
      <div className="alog__side">
        <img src={imageSrc('grandlion')} alt="" />
        <div>
          <p className="phead__pill">Panel de aliados</p>
          <h2>Bienvenido, aliado.</h2>
          <p>Todo lo que compras con ARIA, en un solo lugar.</p>
          <ul>
            <li><Icon name="check" size={16} /> Estado de tu cuenta de aliado</li>
            <li><Icon name="check" size={16} /> Tus pedidos y cotizaciones</li>
            <li><Icon name="check" size={16} /> Tu asesor a un toque por WhatsApp</li>
          </ul>
        </div>
      </div>
    </section>
  )
}
