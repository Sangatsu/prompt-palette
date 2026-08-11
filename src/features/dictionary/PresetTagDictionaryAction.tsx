import { useMemo, useState } from 'react'
import { Modal } from '../../components/ui/Modal'
import type { PromptDictionaryEntry } from '../../types/dictionary'
import { filterDictionaryEntries } from './filterDictionaryEntries'

type Props = {
  tag: string
  entries: PromptDictionaryEntry[]
  onCreateNew: () => void
  onAddToEntry: (entry: PromptDictionaryEntry) => void
  onClose: () => void
}

export const PresetTagDictionaryAction = ({ tag, entries, onCreateNew, onAddToEntry, onClose }: Props) => {
  const [query, setQuery] = useState('')
  const filteredEntries = useMemo(
    () => filterDictionaryEntries(entries, query, ''),
    [entries, query],
  )

  return (
    <Modal title={`「${tag}」を辞書へ`} eyebrow="ADD TO DICTIONARY" onClose={onClose}>
      <div className="tag-dictionary-action">
        <p className="tag-action-intro">新しい単語にするか、似ている登録済みの単語へ英語候補として追加できます。</p>

        <button className="tag-action-create" type="button" onClick={onCreateNew}>
          <span aria-hidden="true">＋</span>
          <span><strong>新しい単語として登録</strong><small>日本語名とカテゴリを入力します</small></span>
          <b aria-hidden="true">›</b>
        </button>

        <section className="tag-existing-section" aria-label="既存の単語に追加">
          <div className="form-section-heading">
            <div><strong>既存の単語に候補追加</strong><span>似ている日本語キーワードを選択</span></div>
          </div>

          {entries.length > 0 ? <>
            <label className="dictionary-search-field">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="日本語・別名・英語表現を検索"
                aria-label="追加先の辞書項目を検索"
                autoFocus
              />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="追加先の検索語を消去">×</button>}
            </label>

            {filteredEntries.length > 0 ? (
              <div className="tag-entry-candidates">
                {filteredEntries.map((entry) => (
                  <button
                    type="button"
                    key={entry.id}
                    onClick={() => onAddToEntry(entry)}
                    aria-label={`${entry.japanese}に${tag}を英語候補として追加`}
                  >
                    <span><strong>{entry.japanese}</strong><small>{entry.englishOptions.map((option) => option.english).join(' / ')}</small></span>
                    <b>＋ 候補</b>
                  </button>
                ))}
              </div>
            ) : (
              <p className="tag-action-empty">検索に合う辞書項目がありません。</p>
            )}
          </> : (
            <p className="tag-action-empty">既存の単語がまだありません。新しい単語として登録してください。</p>
          )}
        </section>
      </div>
    </Modal>
  )
}
