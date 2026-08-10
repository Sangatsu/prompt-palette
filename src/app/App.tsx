import { useState } from 'react'
import { BottomNavigation, type AppTab } from '../components/layout/BottomNavigation'
import { AppHeader } from '../components/layout/AppHeader'
import { ComposeScreen } from '../features/compose/ComposeScreen'
import { DictionaryScreen } from '../features/dictionary/DictionaryScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { useStorageStatus } from '../hooks/useStorageStatus'

export const App = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('compose')
  const storage = useStorageStatus()

  return (
    <div className="app-shell">
      <AppHeader />
      {storage.state === 'error' && (
        <div className="error-banner" role="alert">ローカルデータベースを開けませんでした。</div>
      )}
      {activeTab === 'compose' && <ComposeScreen entryCount={storage.entryCount} />}
      {activeTab === 'dictionary' && (
        <DictionaryScreen entryCount={storage.entryCount} categoryCount={storage.categoryCount} />
      )}
      {activeTab === 'settings' && <SettingsScreen />}
      <BottomNavigation activeTab={activeTab} onChange={setActiveTab} />
    </div>
  )
}
