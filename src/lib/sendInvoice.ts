import { EMAILJS, emailReady } from '../data/email'
import { money } from '../data/products'
import type { Invoice } from '../state/cart'
import { invoiceUrl } from './invoiceLink'

export type SendState = 'sending' | 'sent' | 'failed' | 'off'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** Envía el recibo al correo del cliente con la plantilla de EmailJS */
export async function sendInvoiceEmail(inv: Invoice, site: { whatsapp: string; phone: string; email: string }): Promise<SendState> {
  if (!emailReady()) return 'off'
  const emailjs = (await import('@emailjs/browser')).default
  const rows = inv.lines
    .map(
      (l) =>
        `<tr><td style="padding:12px 0;border-bottom:1px solid #eceef0;font-size:14px;color:#111315">${esc(l.name)}<br><span style="color:#626870;font-size:12px">Cantidad: ${l.qty}</span></td>` +
        `<td align="right" style="padding:12px 0;border-bottom:1px solid #eceef0;font-size:14px;color:#111315;font-weight:600;white-space:nowrap">${l.price !== null ? money(l.price * l.qty) : 'Por cotizar'}</td></tr>`,
    )
    .join('')
  const d = inv.delivery
  const params = {
    to_email: inv.customer.email,
    to_name: inv.customer.name.split(' ')[0],
    doc_type: 'Recibo de solicitud',
    doc_number: inv.number,
    date: inv.date,
    items_html: rows,
    subtotal: inv.total ? money(inv.subtotal) : 'Por cotizar',
    tax: inv.total ? money(inv.tax) : '—',
    total: inv.total ? money(inv.total) : 'En tu cotización',
    total_label: inv.total ? (inv.pending ? 'Total parcial' : 'Total') : 'Precio',
    delivery: d ? [d.mode, d.city ? `${d.city}, ${d.state}` : ''].filter(Boolean).join(' · ') : 'Por coordinar con tu asesor',
    intro: 'Recibimos tu solicitud. Aquí tienes el recibo con el detalle de lo que pediste.',
    step1: 'Atención al cliente revisa tu solicitud y te escribe por WhatsApp.',
    step2: 'Te enviamos la cotización con precio, disponibilidad y tiempo de entrega.',
    step3: `Al aprobarla, logística revisa, embala y despacha tu pedido. Tu número: ${inv.number}.`,
    view_link: invoiceUrl(inv),
    whatsapp_link: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hola ARIA, envié la solicitud ${inv.number}.`)}`,
    reply_to: site.email,
  }
  try {
    await emailjs.send(EMAILJS.serviceId, EMAILJS.templateId, params, { publicKey: EMAILJS.publicKey })
    return 'sent'
  } catch {
    return 'failed'
  }
}
