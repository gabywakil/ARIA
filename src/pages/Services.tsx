import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { PageHead } from '../components/PageHead'
import interior from '../assets/photos/sentra-interior.jpg'
import { SERVICES } from '../data/site'
import './pages.css'

const DETAIL: Record<string, string> = {
  Financiación: 'Disponible según el producto. Escríbenos por WhatsApp y tu asesor te explica las condiciones de lo que quieres comprar.',
  'Póliza y garantía': 'Las motos financiadas salen con póliza de seguro. La garantía depende de cada producto y te la confirmamos antes de la compra.',
  'Entrega coordinada': 'Retiro en nuestra sede en Anzoátegui, entrega local según la zona y envíos a todo el país por MRW, Zoom o Tealca.',
  'Servicio técnico': 'Taller propio para motos y plantas eléctricas: mantenimiento preventivo, diagnóstico y repuestos originales de las marcas que vendemos.',
  'Alquiler de plantas': 'A partir de enero de 2027: plantas Hyundai GD Power por días, semanas o meses. Escríbenos para reservar.',
  Asesoría: 'Te ayudamos a escoger la moto, el vehículo o la planta según tu uso y presupuesto, por WhatsApp, por teléfono o en la tienda.',
}

export default function Services() {
  return (
    <>
      <PageHead crumb="Servicios" title="Antes, durante y | después de tu compra." lead="Vender es solo el comienzo. Esto es lo que ARIA hace por ti." />
      <section className="sec wrap">
        <ul className="list-rows">
          {SERVICES.map((s) => (
            <li key={s.title}>
              <Icon name={s.icon as IconName} size={30} />
              <h3>{s.title}</h3>
              <p>{DETAIL[s.title]}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="sec wrap">
        <img className="photo-band" src={interior} alt="Interior de un Nissan Sentra en la sala de ARIA" loading="lazy" />
        <div className="two" style={{ marginTop: 40 }}>
          <h2 className="sec__title">¿No sabes qué necesitas?</h2>
          <div style={{ display: 'grid', gap: 18, justifyItems: 'start' }}>
            <p className="sec__lead">Cuéntanos qué buscas y un asesor te responde en menos de 24 horas con opciones y precios.</p>
            <Link className="btn" to="/contacto">Hablar con un asesor</Link>
          </div>
        </div>
      </section>
    </>
  )
}
