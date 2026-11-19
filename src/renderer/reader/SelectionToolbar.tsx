interface Props {
  mode: 'create' | 'remove'
  x: number
  y: number
  onAction(): void
}

/** Botãozinho flutuante: "Destacar" sobre um trecho selecionado, "Remover" sobre um destaque. */
export function SelectionToolbar({ mode, x, y, onAction }: Props) {
  return (
    <div className="selection-toolbar" style={{ left: x, top: y }} onMouseDown={(e) => e.preventDefault()}>
      <button onClick={onAction}>{mode === 'create' ? 'Destacar' : 'Remover'}</button>
    </div>
  )
}
