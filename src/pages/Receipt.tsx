import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { Flow } from '../components/Flow'
import { money } from '../data/products'
import { decodeInvoice } from '../lib/invoiceLink'
import { sendInvoiceEmail, type SendState } from '../lib/sendInvoice'
import { useStore } from '../state/store'
import { useCart } from '../state/cart'
import NotFound from './NotFound'
import './pages.css'

const SENT_KEY = 'aria:sent:v1'
const sentList = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY) ?? '[]')
  } catch {
    return []
  }
}

export default function Receipt() {
  const { site: SITE } = useStore()
  const { number } = useParams()
  const [params] = useSearchParams()
  const { state } = useLocation() as { state?: { send?: boolean } }
  const { invoices } = useCart()
  // Desde el correo el recibo llega dentro del enlace (?d=…), así abre en cualquier equipo
  const inv = invoices.find((i) => i.number === number) ?? (params.get('d') ? decodeInvoice(params.get('d')!) : null)
  const fromEmail = !invoices.some((i) => i.number === number)
  const [mail, setMail] = useState<SendState | null>(null)
  const [pdf, setPdf] = useState(false)

  useEffect(() => {
    if (!inv || !state?.send || sentList().includes(inv.number)) return
    setMail('sending')
    sendInvoiceEmail(inv, SITE).then((r) => {
      setMail(r)
      if (r === 'sent') {
        try {
          localStorage.setItem(SENT_KEY, JSON.stringify([...sentList(), inv.number].slice(-60)))
        } catch {
          /* sin almacenamiento */
        }
      }
    })
    // Solo una vez, al llegar desde el formulario
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv?.number])

  if (!inv) return <NotFound />

  const download = async () => {
    setPdf(true)
    try {
      const { downloadInvoicePdf } = await import('../lib/invoicePdf')
      await downloadInvoicePdf(inv, SITE)
    } finally {
      setPdf(false)
    }
  }
  const wa = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hola ARIA, envié la solicitud ${inv.number}.`)}`
  const steps = [
        { t: 'Atención al cliente', d: 'Nuestro equipo revisa tu solicitud y te escribe por WhatsApp.' },
        { t: 'Cotización', d: 'Te enviamos la cotización con precio, disponibilidad y tiempo de entrega.' },
        { t: 'Logística y despacho', d: 'Al aprobarla, revisamos, embalamos y despachamos tu pedido. En la web no se paga nada.' },
      ]

  return (
    <div className="wrap receipt">
      <div className="noprint">
        {fromEmail ? null : <Flow step={5} />}
        <h1 className="phead__title">{fromEmail ? 'Recibo de tu solicitud' : '¡Listo! Recibimos tu solicitud.'}</h1>
        <p className="phead__lead">Número <strong>{inv.number}</strong>. Guárdalo: lo vas a necesitar para hablar con tu asesor.</p>
      </div>

      {mail ? (
        <div className={`notice noprint notice--${mail}`} role="status">
          <Icon name={mail === 'sent' ? 'check' : 'mail'} />
          <span>
            {mail === 'sending' && <>Enviando una copia a <strong>{inv.customer.email}</strong>…</>}
            {mail === 'sent' && <>Te enviamos una copia a <strong>{inv.customer.email}</strong>. Si no la ves en un par de minutos, revisa la carpeta de spam o promociones.</>}
            {mail === 'failed' && <>No pudimos enviar el correo a <strong>{inv.customer.email}</strong>. Descarga tu recibo aquí abajo o escríbenos por WhatsApp.</>}
            {mail === 'off' && <>Descarga el recibo de tu solicitud en PDF con el botón de abajo. El envío por correo se activa muy pronto.</>}
          </span>
        </div>
      ) : null}

      <div className="receipt__actions noprint">
        <button className="btn btn--lg" onClick={download} disabled={pdf}>
          <Icon name="download" size={18} /> {pdf ? 'Preparando PDF…' : 'Descargar recibo en PDF'}
        </button>
        <a className="btn btn--line btn--lg" href={wa} target="_blank" rel="noreferrer"><Icon name="chat" size={18} /> Hablar con un asesor</a>
      </div>

      <section className="next noprint" aria-label="Qué sigue">
        <h2 className="pdp__h">¿Qué sigue?</h2>
        <ol>
          {steps.map((s, i) => (
            <li key={s.t}><span className="next__n">{i + 1}</span><div><strong>{s.t}</strong><p className="muted">{s.d}</p></div></li>
          ))}
        </ol>
      </section>

      <article className="doc" aria-label={`Recibo de solicitud ${inv.number}`}>
        <header className="doc__top">
          <Logo />
          <p className="doc__id">Recibo de solicitud<strong>{inv.number}</strong>{inv.date}</p>
        </header>
        <div className="doc__parties">
          <div>
            <h2>Emitida por</h2>
            <p><strong>ARIA Inventory & Mobility</strong><br />{SITE.city}<br />{SITE.email}</p>
          </div>
          <div>
            <h2>Cliente</h2>
            <p><strong>{inv.customer.name}</strong><br />{inv.customer.doc}<br />{inv.customer.email}<br />{inv.customer.phone}</p>
          </div>
          {inv.delivery ? (
            <div>
              <h2>Entrega</h2>
              <p><strong>{inv.delivery.mode}</strong>{inv.delivery.address ? <><br />{inv.delivery.address}<br />{inv.delivery.city}, {inv.delivery.state}</> : null}{inv.delivery.notes ? <><br />{inv.delivery.notes}</> : null}</p>
            </div>
          ) : null}
        </div>
        <table>
          <thead><tr><th>Producto</th><th>Cant.</th>{inv.total ? <><th>Precio</th><th>Total</th></> : null}</tr></thead>
          <tbody>
            {inv.lines.map((l) => (
              <tr key={l.name}><td>{l.name}</td><td>{l.qty}</td>{inv.total ? <><td>{l.price !== null ? money(l.price) : 'Por cotizar'}</td><td>{l.price !== null ? money(l.price * l.qty) : 'Por cotizar'}</td></> : null}</tr>
            ))}
          </tbody>
        </table>
        <div className="totals">
          {inv.total ? (
            <>
              <div><span>Subtotal</span><span>{money(inv.subtotal)}</span></div>
              <div><span>IVA 16 %</span><span>{money(inv.tax)}</span></div>
              <div className="totals__grand"><span>{inv.pending ? 'Total parcial' : 'Total'}</span><span>{money(inv.total)}</span></div>
            </>
          ) : (
            <p className="muted" style={{ fontSize: 14 }}>El precio de cada producto llega en tu cotización, junto con la disponibilidad y el tiempo de entrega.</p>
          )}
        </div>
        <footer className="doc__pay">
          <p className="muted">Este documento no es un comprobante de pago. En la web no se cobra nada: un asesor de ARIA te contacta para acordar el pago y la entrega.</p>
        </footer>
      </article>

      <div className="receipt__actions noprint">
        {fromEmail ? null : <Link className="btn btn--line" to={`/seguimiento?n=${inv.number}`}>Seguir mi solicitud</Link>}
        <Link className="btn btn--line" to="/catalogo">Seguir viendo productos</Link>
      </div>
    </div>
  )
}
