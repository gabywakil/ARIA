import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { PageHead } from '../components/PageHead'
import { DELIVERY } from '../data/site'
import './pages.css'

// Mismo orden que el proceso interno de ARIA: solicitud → atención al cliente → cotización → logística → despacho
const STEPS: { icon: IconName; t: string; d: string; more: string }[] = [
  { icon: 'search', t: 'Solicitud', d: 'Eliges lo que necesitas, lo agregas a tu solicitud y la envías desde tu cuenta.', more: 'Al enviarla te llega al correo el recibo de tu solicitud, con su número y el detalle de los productos.' },
  { icon: 'users', t: 'Atención al cliente', d: 'Nuestro equipo revisa tu requerimiento y te escribe por WhatsApp.', more: 'Confirmamos cantidades, medidas y cualquier detalle para cotizarte exactamente lo que necesitas.' },
  { icon: 'doc', t: 'Cotización', d: 'Te preparamos y enviamos la cotización con precio, disponibilidad y tiempo de entrega.', more: 'Algunos productos se despachan desde un pedido mínimo; te lo indicamos en la ficha y en la cotización.' },
  { icon: 'shield', t: 'Logística', d: 'Una vez aprobada, revisamos, controlamos la calidad y embalamos tu producto.', more: 'El pago se acuerda directamente con tu asesor. En la web no se paga nada.' },
  { icon: 'truck', t: 'Despacho', d: 'Retiras en nuestra sede o te lo enviamos a cualquier parte del país.', more: 'Con tu número de solicitud sigues cada paso, y también te avisamos por WhatsApp.' },
]

export default function HowToBuy() {
  return (
    <>
      <PageHead crumb="El proceso" title="Así gestionamos | tu requerimiento." lead="Cinco pasos claros, sin pagar en la web. Un equipo real te acompaña desde la solicitud hasta el despacho.">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
          <Link className="btn" to="/catalogo">Hacer una solicitud</Link>
          <Link className="btn btn--line" to="/seguimiento">Seguir mi solicitud</Link>
        </div>
      </PageHead>
      <section className="sec wrap">
        <ol className="steps6">
          {STEPS.map((s, i) => (
            <li key={s.t} data-rv>
              <span className="steps6__n">{String(i + 1).padStart(2, '0')}</span>
              <Icon name={s.icon} size={26} />
              <h2>{s.t}</h2>
              <p>{s.d}</p>
              <p className="muted">{s.more}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="sec wrap two">
        <div>
          <h2 className="sec__title">¿Y el pago?</h2>
          <ul className="list-plain">
            <li><strong>En la web no se paga nada</strong><span>La página te envía un recibo al correo con el detalle y el número de tu pedido.</span></li>
            <li><strong>Un asesor te contacta</strong><span>Te escribe por WhatsApp para confirmar la disponibilidad y acordar contigo cómo y dónde pagar.</span></li>
            <li><strong>Presenta tu recibo</strong><span>Al retirar o recibir tu pedido, muestra el recibo impreso o en tu teléfono.</span></li>
          </ul>
        </div>
        <div>
          <h2 className="sec__title">Entregas.</h2>
          <ul className="list-plain">
            {DELIVERY.map((d) => <li key={d.id}><strong>{d.id} · {d.short}</strong><span>{d.detail}</span></li>)}
          </ul>
          <Link className="link" to="/legal/envios" style={{ marginTop: 18 }}>Envíos, garantía y devoluciones</Link>
        </div>
      </section>
      <section className="sec wrap">
        <div className="cta-band">
          <div>
            <h2 className="sec__title">¿Compras para una empresa o una flota?</h2>
            <p className="sec__lead">Precios por volumen y un asesor dedicado.</p>
          </div>
          <Link className="btn" to="/empresas">Ver opciones para empresas</Link>
        </div>
      </section>
    </>
  )
}
