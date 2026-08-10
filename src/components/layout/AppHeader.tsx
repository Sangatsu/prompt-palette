type Props = {
  onOpenSettings: () => void
}

export const AppHeader = ({ onOpenSettings }: Props) => (
  <header className="app-header">
    <div className="brand-mark" aria-hidden="true">
      <span />
      <span />
    </div>
    <div>
      <p className="eyebrow">PIXAI PROMPT TOOL</p>
      <h1>Prompt Palette</h1>
    </div>
    <button className="icon-button" type="button" aria-label="設定" onClick={onOpenSettings}>
      <span aria-hidden="true">•••</span>
    </button>
  </header>
)
