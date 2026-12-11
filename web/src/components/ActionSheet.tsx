/** A bottom sheet of choices, standing in for SwiftUI's confirmationDialog. */
export interface SheetAction {
  label: string
  destructive?: boolean
  onSelect: () => void
}

interface Props {
  title: string
  message?: string
  actions: SheetAction[]
  cancelLabel?: string
  onCancel: () => void
}

export function ActionSheet({ title, message, actions, cancelLabel = 'Cancel', onCancel }: Props) {
  return (
    <div class="sheet-backdrop" onClick={onCancel}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div class="sheet-group">
          <div class="sheet-header">
            <strong>{title}</strong>
            {message && <span class="muted small">{message}</span>}
          </div>
          {actions.map((a) => (
            <button key={a.label} type="button" class={a.destructive ? 'destructive' : ''} onClick={a.onSelect}>
              {a.label}
            </button>
          ))}
        </div>
        <div class="sheet-group">
          <button type="button" class="cancel" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
