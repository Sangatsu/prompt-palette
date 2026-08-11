import { useMemo, useState, type FormEvent } from 'react'
import { Modal } from '../../components/ui/Modal'
import type { PresetInput } from '../../hooks/useDictionaryData'
import type { PromptPreset } from '../../types/dictionary'
import { parsePromptTags, promptTagKey } from './parsePromptTags'

type Props = {
  preset?: PromptPreset
  onSave: (input: PresetInput, existing?: PromptPreset) => Promise<void>
  onClose: () => void
}

export const PresetForm = ({ preset, onSave, onClose }: Props) => {
  const [name, setName] = useState(preset?.name ?? '')
  const [aliases, setAliases] = useState(preset?.aliases.join('、') ?? '')
  const [tagText, setTagText] = useState(preset?.tags.join(', ') ?? '')
  const [memo, setMemo] = useState(preset?.memo ?? '')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const tags = useMemo(() => parsePromptTags(tagText), [tagText])

  const updateTags = (nextTags: string[]) => setTagText(nextTags.join(', '))

  const moveTag = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= tags.length) return
    const next = [...tags]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    updateTags(next)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('セット名を入力してください。')
      return
    }
    if (tags.length === 0) {
      setError('英語タグを1つ以上入力してください。')
      return
    }

    setIsSaving(true)
    setError('')
    try {
      await onSave({
        name,
        aliases: aliases.split(/[,、\n]/).map((alias) => alias.trim()).filter(Boolean),
        tags,
        memo,
      }, preset)
      onClose()
    } catch {
      setError('セットを保存できませんでした。もう一度お試しください。')
      setIsSaving(false)
    }
  }

  return (
    <Modal title={preset ? 'セットを編集' : '新しいセット'} eyebrow={preset ? 'EDIT SET' : 'NEW SET'} onClose={onClose} wide>
      <form className="entry-form preset-form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>セット名 <b>必須</b></span>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="例：金髪セミロング男性セット" autoFocus />
        </label>

        <label className="form-field">
          <span>検索用の別名</span>
          <input value={aliases} onChange={(event) => setAliases(event.target.value)} placeholder="金髪男性、キャラ基本セット" />
          <small>「、」またはカンマで区切って入力</small>
        </label>

        <label className="form-field">
          <span>英語タグ <b>必須</b></span>
          <textarea value={tagText} onChange={(event) => setTagText(event.target.value)} placeholder="1boy, male focus, blonde hair, medium hair" rows={5} />
          <small>カンマ・読点・改行で区切ります。同じタグは自動で1つにまとめます。</small>
        </label>

        <section className="preset-tag-editor" aria-live="polite">
          <div className="form-section-heading">
            <div><strong>追加される順番</strong><span>{tags.length} tags</span></div>
          </div>
          {tags.length > 0 ? (
            <ol>
              {tags.map((tag, index) => (
                <li key={promptTagKey(tag)}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{tag}</strong>
                  <div>
                    <button type="button" onClick={() => moveTag(index, 'up')} disabled={index === 0} aria-label={`${tag}を上へ移動`}>↑</button>
                    <button type="button" onClick={() => moveTag(index, 'down')} disabled={index === tags.length - 1} aria-label={`${tag}を下へ移動`}>↓</button>
                    <button className="danger-text" type="button" onClick={() => updateTags(tags.filter((_, tagIndex) => tagIndex !== index))} aria-label={`${tag}を削除`}>×</button>
                  </div>
                </li>
              ))}
            </ol>
          ) : <p>英語タグを入力すると、ここに追加順が表示されます。</p>}
        </section>

        <label className="form-field">
          <span>メモ</span>
          <textarea value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="使い方や調整ポイントなど" rows={3} />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose}>キャンセル</button>
          <button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? '保存中…' : preset ? '変更を保存' : 'セットを登録'}</button>
        </footer>
      </form>
    </Modal>
  )
}
