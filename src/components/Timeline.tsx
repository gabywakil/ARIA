import { Icon } from './Icon'
import { ORDER_FLOW, useStore } from '../state/store'
import type { Invoice } from '../state/cart'

const HINT: Record<string, string> = {
  'Solicitud recibida': 'Recibimos tu requerimiento y ya está en manos de nuestro equipo.',
  'En revisión': 'Atención al cliente revisa tu solicitud y te escribe por WhatsApp.',
  'Cotización enviada': 'Te enviamos la cotización con precio, disponibilidad y tiempo de entrega.',
  'En logística': 'Aprobaste la cotización: revisamos, controlamos y embalamos tu producto.',
  Despachado: 'Tu pedido salió. ¡Gracias por confiar en ARIA!',
}

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''

/** Línea de tiempo del estado de un pedido */
export function Timeline({ inv }: { inv: Invoice }) {
  const { statusOf, data } = useStore()
  const now = statusOf(inv.number)
  const log = data.statusLog[inv.number] ?? []
  const when = (s: string) => (s === 'Solicitud recibida' ? inv.createdAt : [...log].reverse().find((l) => l.s === s)?.at)

  if (now === 'Cancelado') {
    return (
      <ol className="tl tl--off">
        <li data-now><span className="tl__dot" /><div><strong>Solicitud cancelada</strong><small>Si tienes dudas, escríbenos por WhatsApp.</small></div></li>
      </ol>
    )
  }
  const idx = ORDER_FLOW.indexOf(now as (typeof ORDER_FLOW)[number])
  const steps = ORDER_FLOW.map((s) => (s === 'Despachado' && inv.delivery?.mode === 'Retiro en tienda' ? 'Listo para retirar' : s))
  return (
    <ol className="tl" aria-label="Estado de tu solicitud">
      {ORDER_FLOW.map((s, i) => (
        <li key={s} data-done={i < idx || (i === idx && i === ORDER_FLOW.length - 1) || undefined} data-now={i === idx || undefined}>
          <span className="tl__dot">{i < idx || (i === idx && i === ORDER_FLOW.length - 1) ? <Icon name="check" size={14} /> : null}</span>
          <div>
            <strong>{steps[i]}</strong>
            <small>{i <= idx ? [fmt(when(s)), i === idx ? HINT[s] : ''].filter(Boolean).join(' · ') : 'Pendiente'}</small>
          </div>
        </li>
      ))}
    </ol>
  )
}
