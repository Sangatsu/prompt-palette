export type AppTab = 'compose' | 'dictionary' | 'settings'

type Props = {
  activeTab: AppTab
  onChange: (tab: AppTab) => void
}

const tabs: { id: AppTab; label: string; icon: string }[] = [
  { id: 'compose', label: '作成', icon: '✦' },
  { id: 'dictionary', label: '辞書', icon: '▤' },
  { id: 'settings', label: '設定', icon: '⚙' },
]

export const BottomNavigation = ({ activeTab, onChange }: Props) => (
  <nav className="bottom-navigation" aria-label="メインナビゲーション">
    {tabs.map((tab) => (
      <button
        className={activeTab === tab.id ? 'is-active' : ''}
        key={tab.id}
        type="button"
        onClick={() => onChange(tab.id)}
        aria-current={activeTab === tab.id ? 'page' : undefined}
      >
        <span className="nav-icon" aria-hidden="true">{tab.icon}</span>
        {tab.label}
      </button>
    ))}
  </nav>
)
