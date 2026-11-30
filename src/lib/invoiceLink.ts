import type { Invoice } from '../state/cart'

/* La factura viaja dentro del enlace del correo: así se abre y se descarga
   desde cualquier teléfono o computadora, sin base de datos. */

const toB64Url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64Url = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)))
}

export function encodeInvoice(inv: Invoice): string {
  // Claves cortas para que el enlace no sea enorme
  const c = {
    n: inv.number, d: inv.date, t: inv.createdAt, k: inv.kind === 'Factura' ? 'F' : 'C',
    c: [inv.customer.name, inv.customer.doc, inv.customer.email, inv.customer.phone],
    e: inv.delivery ? [inv.delivery.mode, inv.delivery.state ?? '', inv.delivery.city ?? '', inv.delivery.address ?? '', inv.delivery.notes ?? ''] : null,
    l: inv.lines.map((l) => [l.name, l.qty, l.price]),
    s: inv.subtotal, x: inv.tax, o: inv.total, p: inv.pending,
  }
  return toB64Url(JSON.stringify(c))
}

export function decodeInvoice(code: string): Invoice | null {
  try {
    const c = JSON.parse(fromB64Url(code))
    return {
      number: c.n, date: c.d, createdAt: c.t, kind: c.k === 'F' ? 'Factura' : 'Cotización',
      customer: { name: c.c[0], doc: c.c[1], email: c.c[2], phone: c.c[3] },
      delivery: c.e ? { mode: c.e[0], state: c.e[1] || undefined, city: c.e[2] || undefined, address: c.e[3] || undefined, notes: c.e[4] || undefined } : undefined,
      method: '',
      lines: c.l.map((l: [string, number, number | null]) => ({ name: l[0], qty: l[1], price: l[2] })),
      subtotal: c.s, tax: c.x, total: c.o, pending: c.p,
    }
  } catch {
    return null
  }
}

/** Enlace público a la factura (lo que va en el botón del correo) */
export function invoiceUrl(inv: Invoice): string {
  const base = location.href.split('#')[0]
  return `${base}#/recibo/${inv.number}?d=${encodeInvoice(inv)}`
}
