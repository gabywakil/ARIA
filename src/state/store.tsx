// Almacén compartido entre la web y el panel admin.
// Con Supabase configurado (src/data/backend.ts) todo se guarda en la base de datos y lo ve todo el mundo.
// Sin configurar, funciona en modo demostración: se guarda en este navegador (localStorage).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { BASE_PRODUCTS, type Product } from '../data/products'
import { SITE as SITE_BASE } from '../data/site'
import { db } from '../lib/db'
import type { Invoice } from './cart'

/** Productos del catálogo grande (repuestos y ferretería completa) que se cargan aparte: ids 100000–299999 */
const isExtraId = (id: number) => id >= 100000 && id < 300000
let EXTRA: Product[] = []
const isBaseId = (id: number) => isExtraId(id) || BASE_PRODUCTS.some((b) => b.id === id)
const baseById = (id: number) => (isExtraId(id) ? EXTRA.find((e) => e.id === id) : BASE_PRODUCTS.find((b) => b.id === id))

export type SiteContent = typeof SITE_BASE & { heroTitle: string; heroLead: string; announcement: string }
/** Estados de un pedido, en el orden en que avanza */
// Mismo orden que el proceso interno: solicitud → atención al cliente → cotización → logística → despacho
export const ORDER_FLOW = ['Solicitud recibida', 'En revisión', 'Cotización enviada', 'En logística', 'Despachado'] as const
export type OrderStatus = (typeof ORDER_FLOW)[number] | 'Cancelado'
export const ORDER_STATUSES: OrderStatus[] = [...ORDER_FLOW, 'Cancelado']
const LEGACY: Record<string, OrderStatus> = { Pendiente: 'Solicitud recibida', Recibido: 'Solicitud recibida', Pagado: 'En revisión', 'Pago confirmado': 'En revisión', Confirmado: 'En revisión', Preparando: 'En logística', 'Listo para entregar': 'En logística', Entregado: 'Despachado' }
export const normStatus = (s?: string): OrderStatus => (s ? LEGACY[s] ?? (s as OrderStatus) : 'Solicitud recibida')

/** Solicitud de una empresa, flota u obra (página Empresas) */
export type Lead = {
  id: string
  date: string
  company: string
  rif: string
  contact: string
  email: string
  phone: string
  need: string
  volume: string
  message: string
  status: 'Nueva' | 'Contactada' | 'Cerrada'
}
export type AllyRequest = {
  id: string
  date: string
  company: string
  rif: string
  type: string
  contact: string
  email: string
  phone: string
  city: string
  interests: string[]
  message: string
  status: 'Nueva' | 'Aprobada' | 'Rechazada'
}

type Data = {
  edited: Record<number, Partial<Product>>
  added: Product[]
  deleted: number[]
  content: Partial<SiteContent>
  orderStatus: Record<string, OrderStatus>
  /** Fecha de cada cambio de estado, para la línea de tiempo del seguimiento */
  statusLog: Record<string, { s: OrderStatus; at: string }[]>
  allies: AllyRequest[]
  leads: Lead[]
  /** Notas internas del admin sobre cada cliente (clave: cédula o RIF) */
  customerNotes: Record<string, string>
  /** Pedidos y cotizaciones guardados en la base de datos (solo con Supabase) */
  orders: Invoice[]
}

const KEY = 'aria:store:v1'
const EMPTY: Data = { edited: {}, added: [], deleted: [], content: {}, orderStatus: {}, statusLog: {}, allies: [], leads: [], customerNotes: {}, orders: [] }

function load(): Data {
  if (db) return EMPTY
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Data) }
  } catch {
    /* sin almacenamiento */
  }
  return EMPTY
}

const DEFAULT_CONTENT = {
  heroTitle: 'Procura y suministros | a tu alcance.',
  heroLead: 'Atendemos requerimientos personales, corporativos e industriales. Selecciona tus productos en la web, recibe tu orden por correo y coordina el pago y la entrega con atención personalizada.',
  announcement: 'Evolución y sostenibilidad · Propósito en cada entrega',
}

type Ctx = {
  /** Productos visibles en la web */
  products: Product[]
  /** Todos, incluidos los ocultos (para el admin) */
  allProducts: Product[]
  byId: Map<number, Product>
  bySlug: Map<string, Product>
  site: SiteContent
  data: Data
  saveProduct: (p: Product) => void
  deleteProduct: (id: number) => void
  restoreProduct: (id: number) => void
  setContent: (c: Partial<SiteContent>) => void
  setOrderStatus: (number: string, s: OrderStatus) => void
  /** Estado actual de un pedido (los pedidos nuevos empiezan en Recibido) */
  statusOf: (number: string) => OrderStatus
  addAlly: (a: Omit<AllyRequest, 'id' | 'date' | 'status'> & { userId?: string }) => void
  addLead: (l: Omit<Lead, 'id' | 'date' | 'status'>) => void
  setLeadStatus: (id: string, s: Lead['status']) => void
  setCustomerNote: (doc: string, note: string) => void
  setAllyStatus: (id: string, s: AllyRequest['status']) => void
  resetAll: () => void
  /** true si los datos vienen de Supabase */
  remote: boolean
  /** true cuando ya se cargó lo publicado (productos y contenido) */
  ready: boolean
  /** true cuando ya llegó el catálogo grande (repuestos y ferretería) */
  catalogReady: boolean
  /** Guarda un pedido o cotización nuevo en la base de datos */
  addOrder: (inv: Invoice) => void
  /** Vuelve a leer pedidos, aliados, empresas y notas (para el admin) */
  refreshAdmin: () => Promise<void>
  /** Busca un pedido en la base de datos por número y últimos 4 del teléfono */
  trackOrder: (num: string, last4: string) => Promise<Invoice | null>
}

const StoreContext = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(load)
  const [ready, setReady] = useState(!db)
  const [extra, setExtra] = useState<Product[]>(EXTRA)
  const [catalogReady, setCatalogReady] = useState(EXTRA.length > 0)

  // El catálogo grande se descarga aparte para que el inicio abra rápido
  useEffect(() => {
    if (EXTRA.length) return
    let off = false
    fetch(`${import.meta.env.BASE_URL}catalogo/extra.json`)
      .then((r) => r.json())
      .then((x: Product[]) => { EXTRA = x; if (!off) setExtra(x) })
      .catch(() => { /* sin conexión: queda el catálogo principal */ })
      .finally(() => { if (!off) setCatalogReady(true) })
    return () => { off = true }
  }, [])

  // Lo publicado (productos y contenido) se lee de Supabase al abrir la página
  useEffect(() => {
    if (!db) return
    let off = false
    ;(async () => {
      const [pr, st] = await Promise.all([db!.from('products').select('id,data,deleted'), db!.from('settings').select('key,value').eq('key', 'content')])
      if (off) return
      const base = new Set(BASE_PRODUCTS.map((b) => b.id))
      const edited: Data['edited'] = {}
      const added: Product[] = []
      const deleted: number[] = []
      for (const row of (pr.data ?? []) as { id: number; data: Product; deleted: boolean }[]) {
        if (row.deleted) deleted.push(row.id)
        else if (base.has(row.id) || isExtraId(row.id)) edited[row.id] = row.data
        else added.push(row.data)
      }
      const content = (st.data?.[0]?.value ?? {}) as Partial<SiteContent>
      setData((d) => ({ ...d, edited, added, deleted, content }))
      setReady(true)
    })()
    return () => { off = true }
  }, [])

  const refreshAdmin = useCallback(async () => {
    if (!db) return
    const [o, a, l, n] = await Promise.all([
      db.from('orders').select('number,data,status,status_log').order('created_at', { ascending: false }).limit(1000),
      db.from('allies').select('id,data,status').order('created_at', { ascending: false }),
      db.from('leads').select('id,data,status').order('created_at', { ascending: false }),
      db.from('settings').select('value').eq('key', 'customerNotes'),
    ])
    const orders = ((o.data ?? []) as { number: string; data: Invoice; status: OrderStatus; status_log: { s: OrderStatus; at: string }[] }[])
    setData((d) => ({
      ...d,
      orders: orders.map((x) => x.data),
      orderStatus: Object.fromEntries(orders.map((x) => [x.number, x.status])),
      statusLog: Object.fromEntries(orders.map((x) => [x.number, x.status_log ?? []])),
      allies: ((a.data ?? []) as { id: string; data: AllyRequest; status: AllyRequest['status'] }[]).map((x) => ({ ...x.data, id: x.id, status: x.status })),
      leads: ((l.data ?? []) as { id: string; data: Lead; status: Lead['status'] }[]).map((x) => ({ ...x.data, id: x.id, status: x.status })),
      customerNotes: (n.data?.[0]?.value ?? {}) as Record<string, string>,
    }))
  }, [])

  const trackOrder = useCallback(async (num: string, last4: string) => {
    if (!db) return null
    const { data: rows } = await db.rpc('track_order', { p_number: num, p_last4: last4 })
    const row = (rows as { data: Invoice; status: OrderStatus; status_log: { s: OrderStatus; at: string }[] }[] | null)?.[0]
    if (!row) return null
    setData((d) => ({ ...d, orderStatus: { ...d.orderStatus, [row.data.number]: row.status }, statusLog: { ...d.statusLog, [row.data.number]: row.status_log ?? [] } }))
    return row.data
  }, [])

  useEffect(() => {
    if (db) return
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      /* lleno o bloqueado: los cambios viven en memoria */
    }
  }, [data])

  // Cambios hechos en otra pestaña (por ejemplo, el admin abierto al lado) se reflejan al instante
  useEffect(() => {
    if (db) return
    const on = (e: StorageEvent) => e.key === KEY && setData(load())
    addEventListener('storage', on)
    return () => removeEventListener('storage', on)
  }, [])

  const saveProduct = useCallback((p: Product) => {
    if (db) void db.from('products').upsert({ id: p.id, data: p, deleted: false, updated_at: new Date().toISOString() }).then(({ error }) => error && console.error(error))
    setData((d) => {
      const isBase = isBaseId(p.id)
      if (isBase) return { ...d, edited: { ...d.edited, [p.id]: p } }
      const exists = d.added.some((a) => a.id === p.id)
      return { ...d, added: exists ? d.added.map((a) => (a.id === p.id ? p : a)) : [p, ...d.added] }
    })
  }, [])
  const findProduct = (d: Data, id: number) => d.added.find((a) => a.id === id) ?? (d.edited[id] ? { ...baseById(id)!, ...d.edited[id] } : baseById(id))
  const deleteProduct = useCallback((id: number) => setData((d) => {
    if (db) void db.from('products').upsert({ id, data: findProduct(d, id) ?? { id }, deleted: true, updated_at: new Date().toISOString() })
    return { ...d, deleted: [...new Set([...d.deleted, id])] }
  }), [])
  const restoreProduct = useCallback((id: number) => setData((d) => {
    if (db) {
      const p = findProduct(d, id)
      const isBaseUntouched = !d.edited[id] && !d.added.some((a) => a.id === id)
      void (isBaseUntouched ? db.from('products').delete().eq('id', id) : db.from('products').upsert({ id, data: p, deleted: false, updated_at: new Date().toISOString() }))
    }
    return { ...d, deleted: d.deleted.filter((x) => x !== id) }
  }), [])
  const setContent = useCallback((c: Partial<SiteContent>) => setData((d) => {
    const content = { ...d.content, ...c }
    if (db) void db.from('settings').upsert({ key: 'content', value: content, updated_at: new Date().toISOString() })
    return { ...d, content }
  }), [])
  const setOrderStatus = useCallback(
    (n: string, s: OrderStatus) =>
      setData((d) => {
        const log = [...(d.statusLog[n] ?? []), { s, at: new Date().toISOString() }]
        if (db) void db.from('orders').update({ status: s, status_log: log }).eq('number', n)
        return { ...d, orderStatus: { ...d.orderStatus, [n]: s }, statusLog: { ...d.statusLog, [n]: log } }
      }),
    [],
  )
  const addOrder = useCallback((inv: Invoice) => {
    if (!db) return
    const at = inv.createdAt ?? new Date().toISOString()
    void db.from('orders').insert({ number: inv.number, data: inv, email: inv.customer.email.toLowerCase(), phone_last4: inv.customer.phone.replace(/\D/g, '').slice(-4), status: 'Solicitud recibida', status_log: [{ s: 'Solicitud recibida', at }] }).then(({ error }) => error && console.error(error))
  }, [])
  const today = () => new Date().toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })
  const addLead = useCallback((l: Omit<Lead, 'id' | 'date' | 'status'>) => {
    const lead: Lead = { ...l, id: `EM-${Date.now().toString().slice(-6)}`, date: today(), status: 'Nueva' }
    if (db) void db.from('leads').insert({ id: lead.id, data: lead, status: 'Nueva' })
    setData((d) => ({ ...d, leads: [lead, ...d.leads] }))
  }, [])
  const setLeadStatus = useCallback((id: string, s: Lead['status']) => {
    if (db) void db.from('leads').update({ status: s }).eq('id', id)
    setData((d) => ({ ...d, leads: d.leads.map((l) => (l.id === id ? { ...l, status: s } : l)) }))
  }, [])
  const setCustomerNote = useCallback((doc: string, note: string) => setData((d) => {
    const customerNotes = { ...d.customerNotes, [doc]: note }
    if (db) void db.from('settings').upsert({ key: 'customerNotes', value: customerNotes })
    return { ...d, customerNotes }
  }), [])
  const addAlly = useCallback((a: Omit<AllyRequest, 'id' | 'date' | 'status'> & { userId?: string }) => {
    const { userId, ...rest } = a
    const ally: AllyRequest = { ...rest, id: `AL-${Date.now().toString().slice(-6)}`, date: today(), status: 'Nueva' }
    if (db) void db.from('allies').insert({ id: ally.id, user_id: userId ?? null, email: ally.email.toLowerCase(), data: ally, status: 'Nueva' }).then(({ error }) => error && console.error(error))
    setData((d) => ({ ...d, allies: [ally, ...d.allies] }))
  }, [])
  const setAllyStatus = useCallback((id: string, s: AllyRequest['status']) => {
    if (db) void db.from('allies').update({ status: s }).eq('id', id)
    setData((d) => ({ ...d, allies: d.allies.map((a) => (a.id === id ? { ...a, status: s } : a)) }))
  }, [])
  const resetAll = useCallback(() => setData(EMPTY), [])

  const value = useMemo<Ctx>(() => {
    const deleted = new Set(data.deleted)
    const merged = [...data.added, ...[...BASE_PRODUCTS, ...extra].map((p) => (data.edited[p.id] ? { ...p, ...data.edited[p.id] } : p))].filter((p) => !deleted.has(p.id))
    const visible = merged.filter((p) => !p.hidden)
    return {
      products: visible,
      allProducts: merged,
      byId: new Map(merged.map((p) => [p.id, p])),
      bySlug: new Map(visible.map((p) => [p.slug, p])),
      site: { ...SITE_BASE, ...DEFAULT_CONTENT, ...data.content },
      data,
      saveProduct,
      deleteProduct,
      restoreProduct,
      setContent,
      setOrderStatus,
      statusOf: (n: string) => normStatus(data.orderStatus[n]),
      addAlly,
      setAllyStatus,
      addLead,
      setLeadStatus,
      setCustomerNote,
      resetAll,
      remote: Boolean(db),
      ready,
      addOrder,
      refreshAdmin,
      trackOrder,
      catalogReady,
    }
  }, [extra, catalogReady, trackOrder, ready, addOrder, refreshAdmin, data, saveProduct, deleteProduct, restoreProduct, setContent, setOrderStatus, addAlly, setAllyStatus, addLead, setLeadStatus, setCustomerNote, resetAll])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const c = useContext(StoreContext)
  if (!c) throw new Error('useStore debe usarse dentro de StoreProvider')
  return c
}
