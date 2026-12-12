import { jsPDF } from 'jspdf'
import logoUrl from '../assets/img/logo.png'
import { money } from '../data/products'
import type { Invoice } from '../state/cart'

const GREEN: [number, number, number] = [7, 128, 63]
const INK: [number, number, number] = [17, 19, 21]
const GREY: [number, number, number] = [98, 104, 112]
const LINE: [number, number, number] = [226, 229, 232]

async function loadImage(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  c.getContext('2d')!.drawImage(img, 0, 0)
  return { data: c.toDataURL('image/png'), w: img.naturalWidth, h: img.naturalHeight }
}

/** Genera y descarga el recibo en PDF (carta, vectorial, con texto seleccionable) */
export async function downloadInvoicePdf(inv: Invoice, site: { city: string; email: string; phone: string }) {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 48
  let y = M

  // Encabezado
  try {
    const logo = await loadImage(logoUrl)
    const lh = 34
    doc.addImage(logo.data, 'PNG', M, y, (logo.w / logo.h) * lh, lh)
  } catch {
    doc.setFont('helvetica', 'bold').setFontSize(20).setTextColor(...INK).text('ARIA', M, y + 24)
  }
  doc.setFont('helvetica', 'bold').setFontSize(22).setTextColor(...INK)
  doc.text((inv.kind === 'Factura' ? 'RECIBO' : 'COTIZACIÓN'), W - M, y + 14, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...GREY)
  doc.text(`N.º ${inv.number}`, W - M, y + 30, { align: 'right' })
  doc.text(inv.date, W - M, y + 44, { align: 'right' })
  y += 64
  doc.setDrawColor(...GREEN).setLineWidth(2).line(M, y, W - M, y)
  y += 26

  // Emisor, cliente y entrega
  const col = (W - 2 * M) / 3
  const block = (x: number, title: string, lines: string[]) => {
    doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(...GREY).text(title.toUpperCase(), x, y)
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...INK)
    let yy = y + 15
    lines.filter(Boolean).forEach((l, i) => {
      if (i === 0) doc.setFont('helvetica', 'bold')
      const wrapped = doc.splitTextToSize(l, col - 14) as string[]
      doc.text(wrapped, x, yy)
      yy += wrapped.length * 13
      doc.setFont('helvetica', 'normal')
    })
    return yy
  }
  const d = inv.delivery
  const ends = [
    block(M, 'Emitida por', ['ARIA Inventory & Mobility', site.city, site.email, site.phone]),
    block(M + col, 'Cliente', [inv.customer.name, inv.customer.doc, inv.customer.email, inv.customer.phone]),
    block(M + 2 * col, 'Entrega', d ? [d.mode, d.address ?? '', d.city ? `${d.city}, ${d.state}` : '', d.notes ?? ''] : ['Por coordinar con tu asesor']),
  ]
  y = Math.max(...ends) + 20

  // Tabla de productos
  const cx = { name: M + 10, qty: W - M - 190, price: W - M - 100, total: W - M - 10 }
  doc.setFillColor(246, 247, 248).roundedRect(M, y, W - 2 * M, 26, 6, 6, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...GREY)
  doc.text('PRODUCTO', cx.name, y + 17)
  doc.text('CANT.', cx.qty, y + 17, { align: 'right' })
  doc.text('PRECIO', cx.price, y + 17, { align: 'right' })
  doc.text('TOTAL', cx.total, y + 17, { align: 'right' })
  y += 26
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...INK)
  for (const l of inv.lines) {
    const name = doc.splitTextToSize(l.name, cx.qty - cx.name - 40) as string[]
    const h = Math.max(28, name.length * 13 + 14)
    if (y + h > H - 220) {
      doc.addPage()
      y = M
    }
    doc.text(name, cx.name, y + 18)
    doc.text(String(l.qty), cx.qty, y + 18, { align: 'right' })
    doc.text(l.price !== null ? money(l.price) : 'Por cotizar', cx.price, y + 18, { align: 'right' })
    doc.text(l.price !== null ? money(l.price * l.qty) : 'Por cotizar', cx.total, y + 18, { align: 'right' })
    y += h
    doc.setDrawColor(...LINE).setLineWidth(0.7).line(M, y, W - M, y)
  }

  // Totales
  y += 16
  const tl = W - M - 200
  const row = (label: string, value: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(bold ? 13 : 10).setTextColor(...(bold ? INK : GREY))
    doc.text(label, tl, y)
    doc.setTextColor(...INK).text(value, W - M - 10, y, { align: 'right' })
    y += bold ? 22 : 17
  }
  row('Subtotal', money(inv.subtotal))
  row('IVA 16 %', money(inv.tax))
  doc.setDrawColor(...INK).setLineWidth(1).line(tl, y - 8, W - M, y - 8)
  y += 6
  row(inv.pending ? 'Total parcial (US$)' : 'Total (US$)', money(inv.total), true)

  // Qué sigue
  y += 14
  const steps = inv.kind === 'Factura'
    ? [
        'Este recibo no es un comprobante de pago. En la web no se cobra nada.',
        'Un asesor de ARIA te escribe por WhatsApp para confirmar la disponibilidad y acordar el pago y la entrega.',
        `Si quieres adelantarte, escríbenos al ${site.phone} con tu número de recibo ${inv.number}.`,
      ]
    : [
        inv.pending ? `Te enviamos el precio de los productos marcados "Por cotizar" en menos de 24 horas.` : 'Un asesor te confirma la disponibilidad y el pago por WhatsApp.',
        'Un asesor de ARIA te escribe por WhatsApp para resolver tus dudas. La cotización no te compromete.',
        `Para confirmar, escríbenos al ${site.phone} con tu número ${inv.number}.`,
      ]
  const boxH = 30 + steps.length * 30
  if (y + boxH > H - M) {
    doc.addPage()
    y = M
  }
  doc.setFillColor(240, 248, 244).roundedRect(M, y, W - 2 * M, boxH, 10, 10, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...GREEN).text('¿Qué sigue?', M + 18, y + 22)
  let sy = y + 42
  steps.forEach((t, i) => {
    doc.setFillColor(...GREEN).circle(M + 26, sy - 4, 8, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(255, 255, 255).text(String(i + 1), M + 26, sy - 1, { align: 'center' })
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...INK)
    const tx = doc.splitTextToSize(t, W - 2 * M - 70) as string[]
    doc.text(tx, M + 44, sy)
    sy += Math.max(30, tx.length * 13 + 10)
  })

  // Pie
  doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...GREY)
  doc.text('ARIA Inventory & Mobility · RIF J-50760347-4 · Anzoátegui, Venezuela · ariainventory.ventas@gmail.com', W / 2, H - 28, { align: 'center' })

  doc.save(`ARIA-${inv.number}.pdf`)
}
