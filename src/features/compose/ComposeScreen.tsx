import { useMemo, useState } from 'react'
import type { EnglishOption, Category, PromptDictionaryEntry, PromptPreset } from '../../types/dictionary'
import type { PromptItem } from '../../types/prompt'
import { PromptEditor } from './PromptEditor'
import { searchDictionary } from './searchDictionary'

type Props = {
  entries: PromptDictionaryEntry[]
  categories: Category[]
  presets: PromptPreset[]
  promptItems: PromptItem[]
  promptText: string
  onAddOption: (entry: PromptDictionaryEntry, option: EnglishOption) => void
  onAddPreset: (preset: PromptPreset) => { added: number; skipped: number }
  isSelected: (entryId: string, optionId: string) => boolean
  onRemovePromptItem: (id: string) => void
  onMovePromptItem: (id: string, direction: 'up' | 'down') => void
  onClearPrompt: () => void
  onOpenDictionary: () => void
}

export const ComposeScreen = ({
  entries,
  categories,
  presets,
  promptItems,
  promptText,
  onAddOption,
  onAddPreset,
  isSelected,
  onRemovePromptItem,
  onMovePromptItem,
  onClearPrompt,
  onOpenDictionary,
}: Props) => {
  const [query, setQuery] = useState('')
  const [isPromptEditorOpen, setIsPromptEditorOpen] = useState(false)
  const [message, setMessage] = useState('')
  const results = useMemo(() => searchDictionary(entries, query), [entries, query])
  const presetResults = useMemo(() => {
    const terms = query.normalize('NFKC').toLocaleLowerCase('ja-JP').trim().split(/\s+/).filter(Boolean)
    if (terms.length === 0) return presets
    return presets.filter((preset) => {
      const searchable = [preset.name, ...preset.aliases, ...preset.tags].join(' ').normalize('NFKC').toLocaleLowerCase('ja-JP')
      return terms.every((term) => searchable.includes(term))
    })
  }, [presets, query])
  const resultCount = results.length + presetResults.length

  const categoryName = (categoryId: string) => (
    categories.find((category) => category.id === categoryId)?.name ?? '未分類'
  )

  const handleAddPreset = (preset: PromptPreset) => {
    const result = onAddPreset(preset)
    setMessage(result.added === 0
      ? 'セット内のタグはすべて追加済みです'
      : `${preset.name}から${result.added}件追加${result.skipped > 0 ? `、${result.skipped}件は追加済み` : ''}`)
  }

  return (
    <main className="screen compose-screen">
      <section className="compose-sidebar">
        <div className="intro-block">
          <p className="section-kicker">BUILD YOUR PROMPT</p>
          <h2>思い描いた一枚を、<br />ことばから。</h2>
          <p>日本語で探して、ぴったりの英語表現を選びましょう。</p>
        </div>

        <section className="search-card" aria-labelledby="search-title">
          <label id="search-title" htmlFor="prompt-search">辞書を検索</label>
          <div className="search-input-wrap">
            <span aria-hidden="true">⌕</span>
            <input
              id="prompt-search"
              type="search"
              placeholder="例：見下ろす、笑顔、黒髪"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="検索語を消去">×</button>}
          </div>
          <p className="field-hint">日本語キーワードと別名を部分一致で検索します</p>
        </section>
      </section>

      {entries.length + presets.length === 0 ? (
        <section className="empty-state compose-results-empty">
          <div className="empty-illustration" aria-hidden="true"><span>＋</span></div>
          <h3>辞書はまだ空です</h3>
          <p>まずは辞書画面から、よく使う表現を登録していきましょう。</p>
          <button type="button" onClick={onOpenDictionary}>最初の表現を登録</button>
        </section>
      ) : resultCount === 0 ? (
        <section className="no-results-state">
          <span aria-hidden="true">⌕</span>
          <h3>「{query}」は見つかりませんでした</h3>
          <p>別の日本語や、登録した別名で検索してみてください。</p>
          <button className="secondary-button" type="button" onClick={onOpenDictionary}>辞書に登録する</button>
        </section>
      ) : (
        <section className="compose-results" aria-label="検索結果">
          <header className="compose-results-heading">
            <div>
              <p className="section-kicker">{query ? 'SEARCH RESULTS' : 'YOUR DICTIONARY'}</p>
              <h3>{query ? `${resultCount}件見つかりました` : '辞書とセットから選ぶ'}</h3>
            </div>
            {!query && <span>{entries.length} words · {presets.length} sets</span>}
          </header>
          <div className="compose-result-list">
            {presetResults.map((preset) => (
              <article className="compose-result-card compose-preset-card" key={preset.id}>
                <header>
                  <div><span className="preset-badge">SET</span><h3>{preset.name}</h3></div>
                  <small>{preset.tags.length} tags</small>
                </header>
                {preset.aliases.length > 0 && <p className="entry-aliases">{preset.aliases.join('・')}</p>}
                <div className="preset-tags">{preset.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                <button className="preset-add-button" type="button" onClick={() => handleAddPreset(preset)}>＋ まとめて追加</button>
              </article>
            ))}
            {results.map((entry) => (
              <article className="compose-result-card" key={entry.id}>
                <header>
                  <div>
                    <span className="category-badge">{categoryName(entry.categoryId)}</span>
                    <h3>{entry.japanese}</h3>
                  </div>
                  {entry.aliases.length > 0 && <small>{entry.aliases.join('・')}</small>}
                </header>
                <div className="selectable-options">
                  {entry.englishOptions.map((option) => {
                    const selected = isSelected(entry.id, option.id)
                    return (
                      <button
                        className={selected ? 'is-selected' : ''}
                        type="button"
                        key={option.id}
                        onClick={() => onAddOption(entry, option)}
                        disabled={selected}
                        aria-label={`${option.english}${selected ? ' 追加済み' : ' をプロンプトに追加'}`}
                      >
                        <span className="option-add-icon" aria-hidden="true">{selected ? '✓' : '+'}</span>
                        <span className="option-copy"><strong>{option.english}</strong>{option.meaning && <small>{option.meaning}</small>}</span>
                        <span className="option-state">{selected ? '追加済み' : '追加'}</span>
                      </button>
                    )
                  })}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {message && <button className="toast-message" type="button" onClick={() => setMessage('')} aria-label="通知を閉じる"><span>✓</span>{message}</button>}

      <aside className={`prompt-dock${promptItems.length > 0 ? ' has-items' : ''}`} aria-label="現在のプロンプト" aria-live="polite">
        <button className="prompt-dock-trigger" type="button" onClick={() => setIsPromptEditorOpen(true)} disabled={promptItems.length === 0}>
          <span className="prompt-dock-content">
            <span className="prompt-dock-heading">
              <span className="status-dot" />
              <strong>現在のプロンプト</strong>
              <small>{promptItems.length} phrases</small>
            </span>
            <span className="prompt-dock-text">{promptText || '英語候補をタップすると、ここに追加されます'}</span>
          </span>
          {promptItems.length > 0 && <span className="prompt-dock-open" aria-hidden="true">編集 ›</span>}
        </button>
      </aside>

      {isPromptEditorOpen && (
        <PromptEditor
          items={promptItems}
          promptText={promptText}
          onRemove={onRemovePromptItem}
          onMove={onMovePromptItem}
          onClear={onClearPrompt}
          onClose={() => setIsPromptEditorOpen(false)}
        />
      )}
    </main>
  )
}
