import type { ReactNode } from 'react'
import { Words } from './fx'

/** Encabezado de página interior con la estructura de Tilín: banda oscura, pastilla arriba,
 *  título grande centrado (la parte después de "|" va en verde), texto y botones. */
export function PageHead({ title, lead, crumb, eyebrow, children }: { title: string; lead?: string; crumb: string; eyebrow?: string; children?: ReactNode }) {
  const [main, accent] = title.split(' | ')
  return (
    <section className="phead">
      <div className="wrap phead__in">
        <p className="phead__pill">{eyebrow ?? crumb}</p>
        <h1 className="phead__title" key={title}>
          <Words text={main} step={70} />
          {accent ? <span className="phead__accent"> <Words text={accent} step={70} /></span> : null}
        </h1>
        {lead ? <p className="phead__lead">{lead}</p> : null}
        {children ? <div className="phead__extra">{children}</div> : null}
      </div>
    </section>
  )
}
