import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Words } from './fx'

/** Encabezado de página interior, con la estructura de Tilín: banda gris, centrado, título grande que entra palabra por palabra */
export function PageHead({ title, lead, crumb, eyebrow, children }: { title: string; lead?: string; crumb: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <section className="phead">
      <div className="wrap phead__in">
        <nav className="phead__crumb" aria-label="Ruta">
          <Link to="/">Inicio</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{crumb}</span>
        </nav>
        {eyebrow ? <p className="phead__eyebrow">{eyebrow}</p> : null}
        <h1 className="phead__title" key={title}><Words text={title} step={70} /></h1>
        {lead ? <p className="phead__lead">{lead}</p> : null}
        {children ? <div className="phead__extra">{children}</div> : null}
      </div>
    </section>
  )
}
