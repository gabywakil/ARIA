import { Icon } from './Icon'

/** Aviso para los productos que se despachan por orden mínima acumulada */
export function MinOrder({ amount, compact }: { amount: number; compact?: boolean }) {
  return (
    <div className={`minorder${compact ? ' minorder--sm' : ''}`} role="note">
      <Icon name="tag" size={18} />
      <p><strong>Pedido mínimo de US$ {amount} acumulados.</strong> {compact ? 'Aplica a repuestos y productos Nexon; puedes combinarlos.' : 'Este producto se despacha en órdenes desde US$ ' + amount + '. Puedes combinarlo con otros repuestos y productos Nexon hasta llegar al mínimo; tu asesor te confirma el total.'}</p>
    </div>
  )
}
