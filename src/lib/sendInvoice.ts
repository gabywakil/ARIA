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
  const isF = inv.kind === 'Factura'
  const params = {
    to_email: inv.customer.email,
    to_name: inv.customer.name.split(' ')[0],
    doc_type: inv.kind === 'Factura' ? 'Recibo' : 'Cotización',
    doc_number: inv.number,
    date: inv.date,
    items_html: rows,
    subtotal: money(inv.subtotal),
    tax: money(inv.tax),
    total: money(inv.total),
    total_label: inv.pending ? 'Total parcial' : 'Total',
    delivery: d ? [d.mode, d.city ? `${d.city}, ${d.state}` : ''].filter(Boolean).join(' · ') : 'Por coordinar con tu asesor',
    intro: isF
      ? 'Recibimos tu pedido. Aquí tienes tu recibo con el detalle de los productos.'
      : 'Recibimos tu solicitud. Aquí tienes tu cotización con el detalle de los productos.',
    step1: isF ? 'Revisa tu recibo. No es un comprobante de pago: en la web no se cobra nada.' : (inv.pending ? 'Te enviamos el precio de los productos “por cotizar” en menos de 24 horas.' : 'Revisa los precios y el detalle de tu cotización.'),
    step2: 'Un asesor de ARIA te escribe por WhatsApp para confirmar la disponibilidad y acordar contigo el pago y la entrega.',
    step3: `Si quieres adelantarte, escríbenos con tu número ${inv.number}.`,
    view_link: invoiceUrl(inv),
    whatsapp_link: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hola ARIA, tengo ${inv.kind === 'Factura' ? 'el recibo' : 'la cotización'} ${inv.number}.`)}`,
    reply_to: site.email,
  }
  try {
    await emailjs.send(EMAILJS.serviceId, EMAILJS.templateId, params, { publicKey: EMAILJS.publicKey })
    return 'sent'
  } catch {
    return 'failed'
  }
}
