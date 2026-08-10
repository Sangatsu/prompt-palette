import { useState } from 'react'
import type { EntryInput } from '../../hooks/useDictionaryData'
import type { Category, PromptDictionaryEntry } from '../../types/dictionary'
import { CategoryManager } from './CategoryManager'
import { DictionaryEntryForm } from './DictionaryEntryForm'

type Props = {
  entries: PromptDictionaryEntry[]
  categories: Category[]
  onSaveEntry: (input: EntryInput, existing?: PromptDictionaryEntry) => Promise<void>
  onRemoveEntry: (id: string) => Promise<void>
  onSaveCategory: (name: string, existing?: Category) => Promise<void>
  onRemoveCategory: (id: string) => Promise<void>
}

export const DictionaryScreen = ({
  entries,
  categories,
  onSaveEntry,
  onRemoveEntry,
  onSaveCategory,
  onRemoveCategory,
}: Props) => {
  const [editingEntry, setEditingEntry] = useState<PromptDictionaryEntry>()
  const [isEntryFormOpen, setIsEntryFormOpen] = useState(false)
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false)
  const [message, setMessage] = useState('')

  const categoryName = (categoryId: string) => (
    categories.find((category) => category.id === categoryId)?.name ?? '未分類'
  )

  const openCreateForm = () => {
    setEditingEntry(undefined)
    setIsEntryFormOpen(true)
  }

  const openEditForm = (entry: PromptDictionaryEntry) => {
    setEditingEntry(entry)
    setIsEntryFormOpen(true)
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
        <div className="dictionary-heading-actions">
          <button className="secondary-button" type="button" onClick={() => setIsCategoryManagerOpen(true)}>カテゴリ管理</button>
          <button className="primary-button" type="button" onClick={openCreateForm} disabled={categories.length === 0}>＋ 新規登録</button>
        </div>
      </header>

      <div className="stat-grid dictionary-stats">
        <article><strong>{entries.length}</strong><span>登録項目</span></article>
        <article><strong>{categories.length}</strong><span>カテゴリ</span></article>
        <article><strong>{entries.reduce((total, entry) => total + entry.englishOptions.length, 0)}</strong><span>英語候補</span></article>
      </div>

      {message && (
        <button className="toast-message" type="button" onClick={() => setMessage('')} aria-label="通知を閉じる">
          <span>✓</span>{message}
        </button>
      )}

      {entries.length === 0 ? (
        <section className="dictionary-empty-state">
          <div className="empty-illustration" aria-hidden="true"><span>＋</span></div>
          <h3>最初の表現を登録しましょう</h3>
          <p>日本語キーワードに、よく使う英語候補と意味のメモを登録できます。</p>
          <button className="primary-button" type="button" onClick={openCreateForm}>表現を登録</button>
        </section>
      ) : (
        <section className="dictionary-list" aria-label="登録済み辞書">
          <div className="list-heading">
            <h3>登録済みの表現</h3>
            <span>更新が新しい順</span>
          </div>
          {entries.map((entry) => (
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

      {isEntryFormOpen && (
        <DictionaryEntryForm
          key={editingEntry?.id ?? 'new-entry'}
          entry={editingEntry}
          categories={categories}
          onSave={handleSaveEntry}
          onClose={() => setIsEntryFormOpen(false)}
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
    </main>
  )
}
