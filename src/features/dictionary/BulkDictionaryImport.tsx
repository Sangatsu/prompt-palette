import { useMemo, useState, type FormEvent } from 'react'
import { Modal } from '../../components/ui/Modal'
import type { EntryInput } from '../../hooks/useDictionaryData'
import type { Category, PromptDictionaryEntry } from '../../types/dictionary'

type Props = {
  categories: Category[]
  entries: PromptDictionaryEntry[]
  onSave: (inputs: EntryInput[]) => Promise<void>
  onClose: () => void
}

const normalizeTag = (tag: string) => tag.trim().replace(/\s+/g, ' ')
const comparisonKey = (tag: string) => normalizeTag(tag).toLocaleLowerCase()

const parsePromptTags = (value: string) => {
  const seen = new Set<string>()
  return value
    .split(/[,，、\n\r]+/)
    .map(normalizeTag)
    .filter((tag) => {
      const key = comparisonKey(tag)
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
}

export const BulkDictionaryImport = ({ categories, entries, onSave, onClose }: Props) => {
  const [source, setSource] = useState('')
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const parsedTags = useMemo(() => parsePromptTags(source), [source])
  const existingTags = useMemo(() => new Set(
    entries.flatMap((entry) => entry.englishOptions.map((option) => comparisonKey(option.english))),
  ), [entries])
  const newTags = useMemo(
    () => parsedTags.filter((tag) => !existingTags.has(comparisonKey(tag))),
    [existingTags, parsedTags],
  )
  const skippedCount = parsedTags.length - newTags.length

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!categoryId || newTags.length === 0) return

    setIsSaving(true)
    setError('')
    try {
      await onSave(newTags.map((tag) => ({
        japanese: tag,
        categoryId,
        aliases: [],
        englishOptions: [{ english: tag }],
      })))
      onClose()
    } catch {
      setError('登録できませんでした。もう一度お試しください。')
      setIsSaving(false)
    }
  }

  return (
    <Modal title="プロンプトからまとめて登録" eyebrow="BULK IMPORT" onClose={onClose} wide>
      <form className="entry-form bulk-import-form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>プロンプトを貼り付け</span>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            placeholder="solo, blond hair, green eyes, on bed"
            rows={6}
            autoFocus
          />
          <small>カンマ・読点・改行で区切ります。前後の空白と同じタグの重複は自動で整理されます。</small>
        </label>

        <label className="form-field">
          <span>登録先カテゴリ <b>必須</b></span>
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>

        <section className="bulk-import-preview" aria-live="polite">
          <div className="form-section-heading">
            <div><strong>登録プレビュー</strong><span>{newTags.length}件を新しく登録</span></div>
            {skippedCount > 0 && <small>{skippedCount}件は登録済みのため除外</small>}
          </div>
          {newTags.length > 0 ? (
            <div className="bulk-tag-list">
              {newTags.map((tag) => <span key={comparisonKey(tag)}>{tag}</span>)}
            </div>
          ) : (
            <p>{source.trim() ? '新しく登録できるタグはありません。' : '貼り付けると、ここに登録内容が表示されます。'}</p>
          )}
          <p className="bulk-import-note">日本語キーワードは一旦タグと同じ名前で登録されます。必要なものだけ後から編集できます。</p>
        </section>

        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose}>キャンセル</button>
          <button className="primary-button" type="submit" disabled={isSaving || newTags.length === 0}>
            {isSaving ? '登録中…' : `${newTags.length}件を登録`}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
