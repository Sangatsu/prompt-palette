import { useMemo, useState } from 'react'
import type { EntryInput, PresetInput } from '../../hooks/useDictionaryData'
import type { Category, PromptDictionaryEntry, PromptPreset } from '../../types/dictionary'
import { CategoryManager } from './CategoryManager'
import { BulkDictionaryImport } from './BulkDictionaryImport'
import { DictionaryEntryForm } from './DictionaryEntryForm'
import { filterDictionaryEntries } from './filterDictionaryEntries'
import { promptTagKey } from './parsePromptTags'
import { PresetCollection } from './PresetCollection'
import { PresetTagDictionaryAction } from './PresetTagDictionaryAction'

type Props = {
  entries: PromptDictionaryEntry[]
  categories: Category[]
  presets: PromptPreset[]
  onSaveEntry: (input: EntryInput, existing?: PromptDictionaryEntry) => Promise<void>
  onSaveEntries: (inputs: EntryInput[]) => Promise<void>
  onRemoveEntry: (id: string) => Promise<void>
  onSavePreset: (input: PresetInput, existing?: PromptPreset) => Promise<void>
  onRemovePreset: (id: string) => Promise<void>
  onSaveCategory: (name: string, existing?: Category) => Promise<void>
  onRemoveCategory: (id: string) => Promise<void>
}

export const DictionaryScreen = ({
  entries,
  categories,
  presets,
  onSaveEntry,
  onSaveEntries,
  onRemoveEntry,
  onSavePreset,
  onRemovePreset,
  onSaveCategory,
  onRemoveCategory,
}: Props) => {
  const [activeCollection, setActiveCollection] = useState<'words' | 'presets'>('words')
  const [editingEntry, setEditingEntry] = useState<PromptDictionaryEntry>()
  const [initialEnglish, setInitialEnglish] = useState('')
  const [selectedPresetTag, setSelectedPresetTag] = useState('')
  const [isEntryFormOpen, setIsEntryFormOpen] = useState(false)
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false)
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false)
  const [bulkInitialSource, setBulkInitialSource] = useState('')
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const filteredEntries = useMemo(
    () => filterDictionaryEntries(entries, searchQuery, categoryFilter),
    [entries, searchQuery, categoryFilter],
  )
  const registeredTagKeys = useMemo(() => new Set(
    entries.flatMap((entry) => entry.englishOptions.map((option) => promptTagKey(option.english))),
  ), [entries])

  const categoryName = (categoryId: string) => (
    categories.find((category) => category.id === categoryId)?.name ?? '未分類'
  )

  const openCreateForm = () => {
    setEditingEntry(undefined)
    setInitialEnglish('')
    setIsEntryFormOpen(true)
  }

  const openEditForm = (entry: PromptDictionaryEntry) => {
    setEditingEntry(entry)
    setInitialEnglish('')
    setIsEntryFormOpen(true)
  }

  const openCreateFormFromPresetTag = (tag: string) => {
    if (categories.length === 0) {
      setMessage('単語辞書へ登録する前にカテゴリを作成してください')
      return
    }
    setSelectedPresetTag('')
    setEditingEntry(undefined)
    setInitialEnglish(tag)
    setIsEntryFormOpen(true)
  }

  const openAddTagToEntry = (entry: PromptDictionaryEntry, tag: string) => {
    setSelectedPresetTag('')
    setEditingEntry(entry)
    setInitialEnglish(tag)
    setIsEntryFormOpen(true)
  }

  const openBulkImport = (tags: string[] = []) => {
    if (categories.length === 0) {
      setMessage('まとめて登録する前にカテゴリを作成してください')
      return
    }
    setBulkInitialSource(tags.join(', '))
    setIsBulkImportOpen(true)
  }

  const handleSaveEntry = async (input: EntryInput, existing?: PromptDictionaryEntry) => {
    await onSaveEntry(input, existing)
    setMessage(existing ? '辞書項目を更新しました' : '辞書に登録しました')
  }

  const handleRemoveEntry = async (entry: PromptDictionaryEntry) => {
    if (!window.confirm(`「${entry.japanese}」を辞書から削除しますか？`)) return
    try {
      await onRemoveEntry(entry.id)
      setMessage('辞書項目を削除しました')
    } catch {
      setMessage('削除できませんでした')
    }
  }

  return (
    <main className="screen dictionary-screen">
      <header className="dictionary-heading">
        <div>
          <p className="section-kicker">YOUR COLLECTION</p>
          <h2>辞書管理</h2>
          <p className="lead">日本語と画像生成向け英語表現の組み合わせを育てる場所です。</p>
        </div>
        {activeCollection === 'words' && <div className="dictionary-heading-actions">
          <button className="secondary-button" type="button" onClick={() => setIsCategoryManagerOpen(true)}>カテゴリ管理</button>
          <button className="secondary-button" type="button" onClick={() => openBulkImport()} disabled={categories.length === 0}>まとめて登録</button>
          <button className="primary-button" type="button" onClick={openCreateForm} disabled={categories.length === 0}>＋ 新規登録</button>
        </div>}
      </header>

      <div className="collection-tabs" role="tablist" aria-label="登録データの種類">
        <button type="button" role="tab" aria-selected={activeCollection === 'words'} className={activeCollection === 'words' ? 'active' : ''} onClick={() => setActiveCollection('words')}>単語辞書 <span>{entries.length}</span></button>
        <button type="button" role="tab" aria-selected={activeCollection === 'presets'} className={activeCollection === 'presets' ? 'active' : ''} onClick={() => setActiveCollection('presets')}>セット <span>{presets.length}</span></button>
      </div>

      {message && (
        <button className="toast-message" type="button" onClick={() => setMessage('')} aria-label="通知を閉じる">
          <span>✓</span>{message}
        </button>
      )}

      {activeCollection === 'words' ? <>
      <div className="stat-grid dictionary-stats">
        <article><strong>{entries.length}</strong><span>登録項目</span></article>
        <article><strong>{categories.length}</strong><span>カテゴリ</span></article>
        <article><strong>{entries.reduce((total, entry) => total + entry.englishOptions.length, 0)}</strong><span>英語候補</span></article>
      </div>

      {entries.length > 0 && (
        <section className="dictionary-filters" aria-label="辞書の検索と絞り込み">
          <label className="dictionary-search-field">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="日本語・別名・英語表現を検索"
              aria-label="辞書を検索"
            />
            {searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="辞書の検索語を消去">×</button>}
          </label>
          <label className="category-filter-field">
            <span>カテゴリ</span>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="カテゴリで絞り込み">
              <option value="">すべて</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
        </section>
      )}

      {entries.length === 0 ? (
        <section className="dictionary-empty-state">
          <div className="empty-illustration" aria-hidden="true"><span>＋</span></div>
          <h3>最初の表現を登録しましょう</h3>
          <p>日本語キーワードに、よく使う英語候補と意味のメモを登録できます。</p>
          <button className="primary-button" type="button" onClick={openCreateForm}>表現を登録</button>
          <button className="secondary-button bulk-empty-action" type="button" onClick={() => openBulkImport()}>カンマ区切りでまとめて登録</button>
        </section>
      ) : filteredEntries.length === 0 ? (
        <section className="dictionary-no-results">
          <span aria-hidden="true">⌕</span>
          <h3>条件に合う項目がありません</h3>
          <p>検索語やカテゴリを変更してみてください。</p>
          <button className="secondary-button" type="button" onClick={() => { setSearchQuery(''); setCategoryFilter('') }}>絞り込みを解除</button>
        </section>
      ) : (
        <section className="dictionary-list" aria-label="登録済み辞書">
          <div className="list-heading">
            <h3>{searchQuery || categoryFilter ? `${filteredEntries.length}件の検索結果` : '登録済みの表現'}</h3>
            <span>更新が新しい順</span>
          </div>
          {filteredEntries.map((entry) => (
            <article className="dictionary-entry-card" key={entry.id}>
              <div className="entry-card-main">
                <div className="entry-title-row">
                  <div>
                    <span className="category-badge">{categoryName(entry.categoryId)}</span>
                    <h3>{entry.japanese}</h3>
                  </div>
                  <div className="entry-actions">
                    <button type="button" onClick={() => openEditForm(entry)}>編集</button>
                    <button className="danger-text" type="button" onClick={() => void handleRemoveEntry(entry)}>削除</button>
                  </div>
                </div>
                {entry.aliases.length > 0 && <p className="entry-aliases">別名：{entry.aliases.join('、')}</p>}
                <div className="english-option-preview">
                  {entry.englishOptions.map((option) => (
                    <div key={option.id}>
                      <strong>{option.english}</strong>
                      {option.meaning && <span>{option.meaning}</span>}
                      {option.memo && <small>{option.memo}</small>}
                    </div>
                  ))}
                </div>
                {entry.memo && <p className="entry-memo">{entry.memo}</p>}
              </div>
            </article>
          ))}
        </section>
      )}
      </> : (
        <PresetCollection
          presets={presets}
          registeredTagKeys={registeredTagKeys}
          onSave={onSavePreset}
          onRemove={onRemovePreset}
          onRegisterTag={setSelectedPresetTag}
          onRegisterTags={openBulkImport}
          onMessage={setMessage}
        />
      )}

      {selectedPresetTag && (
        <PresetTagDictionaryAction
          tag={selectedPresetTag}
          entries={entries}
          onCreateNew={() => openCreateFormFromPresetTag(selectedPresetTag)}
          onAddToEntry={(entry) => openAddTagToEntry(entry, selectedPresetTag)}
          onClose={() => setSelectedPresetTag('')}
        />
      )}

      {isEntryFormOpen && (
        <DictionaryEntryForm
          key={editingEntry?.id ?? 'new-entry'}
          entry={editingEntry}
          initialEnglish={initialEnglish}
          categories={categories}
          onSave={handleSaveEntry}
          onClose={() => { setIsEntryFormOpen(false); setInitialEnglish('') }}
        />
      )}
      {isCategoryManagerOpen && (
        <CategoryManager
          categories={categories}
          entries={entries}
          onSave={onSaveCategory}
          onRemove={onRemoveCategory}
          onClose={() => setIsCategoryManagerOpen(false)}
        />
      )}
      {isBulkImportOpen && (
        <BulkDictionaryImport
          key={bulkInitialSource || 'manual-bulk-import'}
          categories={categories}
          entries={entries}
          initialSource={bulkInitialSource}
          onSave={async (inputs) => {
            await onSaveEntries(inputs)
            setMessage(`${inputs.length}件を辞書に登録しました`)
          }}
          onClose={() => { setIsBulkImportOpen(false); setBulkInitialSource('') }}
        />
      )}
    </main>
  )
}
