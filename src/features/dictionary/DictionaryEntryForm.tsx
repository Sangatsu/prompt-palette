import { useState, type FormEvent } from 'react'
import type { EntryInput } from '../../hooks/useDictionaryData'
import type { Category, PromptDictionaryEntry } from '../../types/dictionary'
import { Modal } from '../../components/ui/Modal'

type DraftEnglishOption = {
  key: string
  id?: string
  english: string
  meaning: string
  memo: string
}

type Props = {
  entry?: PromptDictionaryEntry
  initialEnglish?: string
  categories: Category[]
  onSave: (input: EntryInput, existing?: PromptDictionaryEntry) => Promise<void>
  onClose: () => void
}

const createBlankOption = (english = ''): DraftEnglishOption => ({
  key: crypto.randomUUID(),
  english,
  meaning: '',
  memo: '',
})

const createDraftOptions = (entry?: PromptDictionaryEntry, initialEnglish?: string) => {
  const options: DraftEnglishOption[] = entry?.englishOptions.map((option) => ({
    key: option.id,
    id: option.id,
    english: option.english,
    meaning: option.meaning ?? '',
    memo: option.memo ?? '',
  })) ?? []

  if (initialEnglish) options.push(createBlankOption(initialEnglish))
  return options.length > 0 ? options : [createBlankOption()]
}

export const DictionaryEntryForm = ({ entry, initialEnglish, categories, onSave, onClose }: Props) => {
  const [japanese, setJapanese] = useState(entry?.japanese ?? '')
  const [categoryId, setCategoryId] = useState(entry?.categoryId ?? categories[0]?.id ?? '')
  const [aliases, setAliases] = useState(entry?.aliases.join('、') ?? '')
  const [memo, setMemo] = useState(entry?.memo ?? '')
  const [englishOptions, setEnglishOptions] = useState<DraftEnglishOption[]>(
    createDraftOptions(entry, initialEnglish),
  )
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const updateOption = (key: string, field: keyof Omit<DraftEnglishOption, 'key' | 'id'>, value: string) => {
    setEnglishOptions((options) => options.map((option) => (
      option.key === key ? { ...option, [field]: value } : option
    )))
  }

  const removeOption = (key: string) => {
    setEnglishOptions((options) => options.length === 1 ? options : options.filter((option) => option.key !== key))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const validOptions = englishOptions.filter((option) => option.english.trim())

    if (!japanese.trim()) {
      setError('日本語キーワードを入力してください。')
      return
    }
    if (!categoryId) {
      setError('カテゴリを選択してください。')
      return
    }
    if (validOptions.length === 0) {
      setError('英語候補を1つ以上入力してください。')
      return
    }

    setIsSaving(true)
    setError('')
    try {
      await onSave({
        japanese,
        categoryId,
        aliases: aliases.split(/[,、\n]/).map((alias) => alias.trim()).filter(Boolean),
        memo,
        englishOptions: validOptions.map(({ id, english, meaning, memo: optionMemo }) => ({
          id,
          english,
          meaning,
          memo: optionMemo,
        })),
      }, entry)
      onClose()
    } catch {
      setError('保存できませんでした。もう一度お試しください。')
      setIsSaving(false)
    }
  }

  return (
    <Modal
      title={entry ? '辞書項目を編集' : '新しい表現を登録'}
      eyebrow={entry ? 'EDIT ENTRY' : 'NEW ENTRY'}
      onClose={onClose}
      wide
    >
      <form className="entry-form" onSubmit={handleSubmit}>
        {initialEnglish && (
          <p className="prefill-note">
            <span aria-hidden="true">↗</span>
            {entry ? <><strong>{initialEnglish}</strong> を新しい英語候補に追加しました</> : <>セットから <strong>{initialEnglish}</strong> を引き継ぎました</>}
          </p>
        )}
        <div className="form-grid">
          <label className="form-field">
            <span>日本語キーワード <b>必須</b></span>
            <input value={japanese} onChange={(event) => setJapanese(event.target.value)} placeholder="例：見下ろす" autoFocus />
          </label>
          <label className="form-field">
            <span>カテゴリ <b>必須</b></span>
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
        </div>

        <label className="form-field">
          <span>検索用の別名</span>
          <input value={aliases} onChange={(event) => setAliases(event.target.value)} placeholder="上から、俯瞰、高い位置" />
          <small>「、」またはカンマで区切って入力</small>
        </label>

        <div className="english-options-section">
          <div className="form-section-heading">
            <div><strong>英語候補</strong><span>1つ以上登録してください</span></div>
            <button className="text-button" type="button" onClick={() => setEnglishOptions((options) => [...options, createBlankOption()])}>＋ 候補を追加</button>
          </div>
          <div className="english-option-list">
            {englishOptions.map((option, index) => (
              <article className="english-option-card" key={option.key}>
                <div className="option-number">{String(index + 1).padStart(2, '0')}</div>
                <div className="option-fields">
                  <label className="form-field">
                    <span>英語表現 {index === 0 && <b>必須</b>}</span>
                    <input value={option.english} onChange={(event) => updateOption(option.key, 'english', event.target.value)} placeholder="例：from above" />
                  </label>
                  <label className="form-field">
                    <span>日本語の意味・使い分け</span>
                    <input value={option.meaning} onChange={(event) => updateOption(option.key, 'meaning', event.target.value)} placeholder="例：上から見た構図" />
                  </label>
                  <label className="form-field option-memo-field">
                    <span>候補メモ</span>
                    <input value={option.memo} onChange={(event) => updateOption(option.key, 'memo', event.target.value)} placeholder="任意" />
                  </label>
                </div>
                <button className="remove-option-button" type="button" onClick={() => removeOption(option.key)} disabled={englishOptions.length === 1} aria-label={`${index + 1}番目の英語候補を削除`}>×</button>
              </article>
            ))}
          </div>
        </div>

        <label className="form-field">
          <span>項目全体のメモ</span>
          <textarea value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="使い方や注意点など" rows={3} />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose}>キャンセル</button>
          <button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? '保存中…' : entry ? '変更を保存' : '辞書に登録'}</button>
        </footer>
      </form>
    </Modal>
  )
}
