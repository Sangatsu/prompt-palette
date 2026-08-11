import { useMemo, useState } from 'react'
import type { PresetInput } from '../../hooks/useDictionaryData'
import type { PromptPreset } from '../../types/dictionary'
import { promptTagKey } from './parsePromptTags'
import { PresetForm } from './PresetForm'

type Props = {
  presets: PromptPreset[]
  registeredTagKeys: ReadonlySet<string>
  onSave: (input: PresetInput, existing?: PromptPreset) => Promise<void>
  onRemove: (id: string) => Promise<void>
  onRegisterTag: (tag: string) => void
  onRegisterTags: (tags: string[]) => void
  onMessage: (message: string) => void
}

const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase('ja-JP').trim()

export const PresetCollection = ({ presets, registeredTagKeys, onSave, onRemove, onRegisterTag, onRegisterTags, onMessage }: Props) => {
  const [query, setQuery] = useState('')
  const [editingPreset, setEditingPreset] = useState<PromptPreset>()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const filteredPresets = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean)
    if (terms.length === 0) return presets
    return presets.filter((preset) => {
      const searchable = normalize([preset.name, ...preset.aliases, ...preset.tags].join(' '))
      return terms.every((term) => searchable.includes(term))
    })
  }, [presets, query])

  const openCreate = () => {
    setEditingPreset(undefined)
    setIsFormOpen(true)
  }

  const handleSave = async (input: PresetInput, existing?: PromptPreset) => {
    await onSave(input, existing)
    onMessage(existing ? 'セットを更新しました' : 'セットを登録しました')
  }

  const handleRemove = async (preset: PromptPreset) => {
    if (!window.confirm(`セット「${preset.name}」を削除しますか？`)) return
    try {
      await onRemove(preset.id)
      onMessage('セットを削除しました')
    } catch {
      onMessage('セットを削除できませんでした')
    }
  }

  return (
    <>
      <section className="preset-toolbar">
        <label className="dictionary-search-field">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="セット名・別名・英語タグを検索" aria-label="セットを検索" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="セットの検索語を消去">×</button>}
        </label>
        <button className="primary-button" type="button" onClick={openCreate}>＋ 新しいセット</button>
      </section>

      {presets.length === 0 ? (
        <section className="dictionary-empty-state">
          <div className="empty-illustration preset-empty-illustration" aria-hidden="true"><span>SET</span></div>
          <h3>よく使う組み合わせを登録しましょう</h3>
          <p>複数の英語タグを1セットにして、Composeからまとめて追加できます。</p>
          <button className="primary-button" type="button" onClick={openCreate}>最初のセットを作る</button>
        </section>
      ) : filteredPresets.length === 0 ? (
        <section className="dictionary-no-results">
          <span aria-hidden="true">⌕</span>
          <h3>条件に合うセットがありません</h3>
          <p>セット名、別名、英語タグを変えて検索してみてください。</p>
          <button className="secondary-button" type="button" onClick={() => setQuery('')}>検索を解除</button>
        </section>
      ) : (
        <section className="preset-list" aria-label="登録済みセット">
          <div className="list-heading">
            <h3>{query ? `${filteredPresets.length}件の検索結果` : '登録済みのセット'}</h3>
            <span>更新が新しい順</span>
          </div>
          {filteredPresets.map((preset) => {
            const unregisteredTags = preset.tags.filter((tag) => !registeredTagKeys.has(promptTagKey(tag)))
            return <article className="preset-card" key={preset.id}>
              <header>
                <div><span className="preset-badge">SET</span><h3>{preset.name}</h3></div>
                <div className="entry-actions">
                  <button type="button" onClick={() => { setEditingPreset(preset); setIsFormOpen(true) }}>編集</button>
                  <button className="danger-text" type="button" onClick={() => void handleRemove(preset)}>削除</button>
                </div>
              </header>
              {preset.aliases.length > 0 && <p className="entry-aliases">別名：{preset.aliases.join('、')}</p>}
              <div className="preset-transfer-list" aria-label={`${preset.name}のタグ`}>
                {preset.tags.map((tag) => {
                  const isRegistered = registeredTagKeys.has(promptTagKey(tag))
                  return (
                    <div className={isRegistered ? 'is-registered' : ''} key={tag}>
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => onRegisterTag(tag)}
                        disabled={isRegistered}
                        aria-label={isRegistered ? `${tag}は単語辞書に登録済み` : `${tag}を単語辞書に登録`}
                      >
                        {isRegistered ? '登録済み' : '＋ 辞書へ'}
                      </button>
                    </div>
                  )
                })}
              </div>
              <footer>
                <span><strong>{preset.tags.length}</strong> tags</span>
                {unregisteredTags.length > 0 && (
                  <button type="button" onClick={() => onRegisterTags(unregisteredTags)}>
                    未登録をまとめて辞書へ <strong>{unregisteredTags.length}</strong>
                  </button>
                )}
              </footer>
              {preset.memo && <p className="entry-memo">{preset.memo}</p>}
            </article>
          })}
        </section>
      )}

      {isFormOpen && (
        <PresetForm
          key={editingPreset?.id ?? 'new-preset'}
          preset={editingPreset}
          onSave={handleSave}
          onClose={() => setIsFormOpen(false)}
        />
      )}
    </>
  )
}
