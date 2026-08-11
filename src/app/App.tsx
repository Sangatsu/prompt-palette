import { useState } from 'react'
import { BottomNavigation, type AppTab } from '../components/layout/BottomNavigation'
import { AppHeader } from '../components/layout/AppHeader'
import { PwaStatusBanner } from '../components/layout/PwaStatusBanner'
import { ComposeScreen } from '../features/compose/ComposeScreen'
import { DictionaryScreen } from '../features/dictionary/DictionaryScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { useDictionaryData } from '../hooks/useDictionaryData'
import { useGoogleDriveAutoBackup } from '../hooks/useGoogleDriveAutoBackup'
import { usePromptBuilder } from '../hooks/usePromptBuilder'
import { useAppearance } from '../hooks/useAppearance'

export const App = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('compose')
  const dictionary = useDictionaryData()
  const prompt = usePromptBuilder()
  const appearance = useAppearance()
  const driveBackup = useGoogleDriveAutoBackup({
    dataRevision: dictionary.dataRevision,
    isDataReady: dictionary.status === 'ready',
    onCreateBackup: dictionary.createBackup,
  })

  return (
    <div className="app-shell">
      <AppHeader onOpenSettings={() => setActiveTab('settings')} />
      <PwaStatusBanner />
      {dictionary.status === 'error' && (
        <div className="error-banner" role="alert">ローカルデータベースを開けませんでした。</div>
      )}
      {activeTab === 'compose' && (
        <ComposeScreen
          entries={dictionary.entries}
          categories={dictionary.categories}
          presets={dictionary.presets}
          promptItems={prompt.items}
          promptText={prompt.promptText}
          onAddOption={prompt.addOption}
          onAddPreset={prompt.addPreset}
          isSelected={prompt.isSelected}
          onRemovePromptItem={prompt.removeItem}
          onMovePromptItem={prompt.moveItem}
          onClearPrompt={prompt.clearItems}
          onOpenDictionary={() => setActiveTab('dictionary')}
        />
      )}
      {activeTab === 'dictionary' && (
        <DictionaryScreen
          entries={dictionary.entries}
          categories={dictionary.categories}
          presets={dictionary.presets}
          onSaveEntry={dictionary.saveEntry}
          onSaveEntries={dictionary.saveEntries}
          onRemoveEntry={dictionary.removeEntry}
          onSavePreset={dictionary.savePreset}
          onRemovePreset={dictionary.removePreset}
          onSaveCategory={dictionary.saveCategory}
          onRemoveCategory={dictionary.removeCategory}
        />
      )}
      {activeTab === 'settings' && (
        <SettingsScreen
          entryCount={dictionary.entries.length}
          categoryCount={dictionary.categories.length}
          presetCount={dictionary.presets.length}
          onCreateBackup={dictionary.createBackup}
          onRestoreBackup={dictionary.restoreBackup}
          driveBackup={driveBackup}
          appearance={appearance}
        />
      )}
      <BottomNavigation activeTab={activeTab} onChange={setActiveTab} />
    </div>
  )
}
