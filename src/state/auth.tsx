// Cuentas de clientes: registro e inicio de sesión antes de cotizar o pedir.
// Con Supabase (src/data/backend.ts) usa sus usuarios; sin él, modo demostración en este navegador.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from '../lib/db'

export type Customer = { name: string; email: string; phone: string; doc: string }
export type SignUpData = Customer & { password: string }

type Ctx = {
  user: Customer | null
  ready: boolean
  signUp: (d: SignUpData) => Promise<string | null>
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<string | null>
  updateProfile: (d: Partial<Customer>) => Promise<void>
}

const ACCOUNTS = 'aria:accounts:v1'
const SESSION = 'aria:session:v1'
type LocalAccount = Customer & { hash: string }

async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
const readAccounts = (): LocalAccount[] => { try { return JSON.parse(localStorage.getItem(ACCOUNTS) ?? '[]') } catch { return [] } }
const writeAccounts = (a: LocalAccount[]) => { try { localStorage.setItem(ACCOUNTS, JSON.stringify(a)) } catch { /* sin espacio */ } }
const fromMeta = (email: string, m: Record<string, unknown> | undefined): Customer => ({ email, name: String(m?.name ?? ''), phone: String(m?.phone ?? ''), doc: String(m?.doc ?? '') })

const AuthCtx = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Customer | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (db) {
      void db.auth.getSession().then(({ data }) => {
        const u = data.session?.user
        setUser(u?.email ? fromMeta(u.email, u.user_metadata) : null)
        setReady(true)
      })
      const { data: sub } = db.auth.onAuthStateChange((_e, s) => setUser(s?.user?.email ? fromMeta(s.user.email, s.user.user_metadata) : null))
      return () => sub.subscription.unsubscribe()
    }
    try {
      const email = localStorage.getItem(SESSION)
      const acc = email ? readAccounts().find((a) => a.email === email) : undefined
      if (acc) { const { hash: _h, ...c } = acc; void _h; setUser(c) }
    } catch { /* nada */ }
    setReady(true)
  }, [])

  const signUp = useCallback(async (d: SignUpData) => {
    const email = d.email.trim().toLowerCase()
    const meta = { name: d.name.trim(), phone: d.phone.trim(), doc: d.doc.trim().toUpperCase() }
    if (db) {
      const { data, error } = await db.auth.signUp({ email, password: d.password, options: { data: meta } })
      if (error) return /registered|exists/i.test(error.message) ? 'Ese correo ya tiene una cuenta. Inicia sesión.' : 'No pudimos crear tu cuenta. Intenta de nuevo.'
      if (!data.session) return 'confirm'
      return null
    }
    const all = readAccounts()
    if (all.some((a) => a.email === email)) return 'Ese correo ya tiene una cuenta. Inicia sesión.'
    const acc: LocalAccount = { email, ...meta, hash: await sha256(email + d.password) }
    writeAccounts([...all, acc])
    try { localStorage.setItem(SESSION, email) } catch { /* nada */ }
    setUser({ email, ...meta })
    return null
  }, [])

  const signIn = useCallback(async (emailRaw: string, password: string) => {
    const email = emailRaw.trim().toLowerCase()
    if (db) {
      const { error } = await db.auth.signInWithPassword({ email, password })
      if (error) return /confirm/i.test(error.message) ? 'Confirma tu correo: te enviamos un enlace al registrarte.' : 'Correo o contraseña incorrectos.'
      return null
    }
    const acc = readAccounts().find((a) => a.email === email)
    if (!acc || acc.hash !== (await sha256(email + password))) return 'Correo o contraseña incorrectos.'
    try { localStorage.setItem(SESSION, email) } catch { /* nada */ }
    const { hash: _h, ...c } = acc; void _h
    setUser(c)
    return null
  }, [])

  const signOut = useCallback(async () => {
    if (db) await db.auth.signOut()
    try { localStorage.removeItem(SESSION) } catch { /* nada */ }
    setUser(null)
  }, [])

  const resetPassword = useCallback(async (emailRaw: string) => {
    if (!db) return 'En modo demostración no se envían correos. Crea una cuenta nueva.'
    const { error } = await db.auth.resetPasswordForEmail(emailRaw.trim(), { redirectTo: `${location.origin}${location.pathname}#/cuenta/entrar` })
    return error ? 'No pudimos enviar el correo. Intenta de nuevo.' : null
  }, [])

  const updateProfile = useCallback(async (d: Partial<Customer>) => {
    setUser((u) => (u ? { ...u, ...d } : u))
    if (db) {
      const { data } = await db.auth.updateUser({ data: { name: d.name, phone: d.phone, doc: d.doc } })
      if (data.user) await db.from('profiles').update({ name: d.name, phone: d.phone, doc: d.doc }).eq('id', data.user.id)
      return
    }
    writeAccounts(readAccounts().map((a) => (user && a.email === user.email ? { ...a, ...d, email: a.email } : a)))
  }, [user])

  const value = useMemo(() => ({ user, ready, signUp, signIn, signOut, resetPassword, updateProfile }), [user, ready, signUp, signIn, signOut, resetPassword, updateProfile])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('useAuth fuera de AuthProvider')
  return c
}
