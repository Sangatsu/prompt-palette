import { useMemo, useState } from 'react'
import type { EnglishOption, Category, PromptDictionaryEntry } from '../../types/dictionary'
import type { PromptItem } from '../../types/prompt'
import { searchDictionary } from './searchDictionary'

type Props = {
  entries: PromptDictionaryEntry[]
  categories: Category[]
  promptItems: PromptItem[]
  promptText: string
  onAddOption: (entry: PromptDictionaryEntry, option: EnglishOption) => void
  isSelected: (entryId: string, optionId: string) => boolean
  onOpenDictionary: () => void
}

export const ComposeScreen = ({
  entries,
  categories,
  promptItems,
  promptText,
  onAddOption,
  isSelected,
  onOpenDictionary,
}: Props) => {
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchDictionary(entries, query), [entries, query])

  const categoryName = (categoryId: string) => (
    categories.find((category) => category.id === categoryId)?.name ?? '未分類'
  )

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

      {entries.length === 0 ? (
        <section className="empty-state compose-results-empty">
          <div className="empty-illustration" aria-hidden="true"><span>＋</span></div>
          <h3>辞書はまだ空です</h3>
          <p>まずは辞書画面から、よく使う表現を登録していきましょう。</p>
          <button type="button" onClick={onOpenDictionary}>最初の表現を登録</button>
        </section>
      ) : results.length === 0 ? (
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
              <h3>{query ? `${results.length}件見つかりました` : '辞書から選ぶ'}</h3>
            </div>
            {!query && <span>{entries.length} entries</span>}
          </header>
          <div className="compose-result-list">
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

      <aside className={`prompt-dock${promptItems.length > 0 ? ' has-items' : ''}`} aria-label="現在のプロンプト" aria-live="polite">
        <div>
          <span className="status-dot" />
          <strong>現在のプロンプト</strong>
          <small>{promptItems.length} phrases</small>
        </div>
        <p>{promptText || '英語候補をタップすると、ここに追加されます'}</p>
      </aside>
    </main>
  )
}
