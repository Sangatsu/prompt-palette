import { useState, type FormEvent } from 'react'
import { Modal } from '../../components/ui/Modal'
import type { Category, PromptDictionaryEntry } from '../../types/dictionary'

type Props = {
  categories: Category[]
  entries: PromptDictionaryEntry[]
  onSave: (name: string, existing?: Category) => Promise<void>
  onRemove: (id: string) => Promise<void>
  onClose: () => void
}

export const CategoryManager = ({ categories, entries, onSave, onRemove, onClose }: Props) => {
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string>()
  const [editingName, setEditingName] = useState('')
  const [message, setMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const entryCount = (categoryId: string) => entries.filter((entry) => entry.categoryId === categoryId).length

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault()
    if (!newName.trim()) return
    setIsSaving(true)
    setMessage('')
    try {
      await onSave(newName)
      setNewName('')
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'CATEGORY_NAME_DUPLICATED' ? '同じ名前のカテゴリがあります。' : 'カテゴリを追加できませんでした。')
    } finally {
      setIsSaving(false)
    }
  }

  const handleRename = async (category: Category) => {
    if (!editingName.trim()) return
    setIsSaving(true)
    setMessage('')
    try {
      await onSave(editingName, category)
      setEditingId(undefined)
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'CATEGORY_NAME_DUPLICATED' ? '同じ名前のカテゴリがあります。' : 'カテゴリ名を変更できませんでした。')
    } finally {
      setIsSaving(false)
    }
  }

  const handleRemove = async (category: Category) => {
    if (!window.confirm(`カテゴリ「${category.name}」を削除しますか？`)) return
    setMessage('')
    try {
      await onRemove(category.id)
    } catch {
      setMessage('使用中のカテゴリ、または最後のカテゴリは削除できません。')
    }
  }

  return (
    <Modal title="カテゴリ管理" eyebrow="CATEGORIES" onClose={onClose}>
      <div className="category-manager">
        <form className="category-add-form" onSubmit={handleAdd}>
          <label className="form-field">
            <span>新しいカテゴリ</span>
            <div className="inline-field">
              <input value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="カテゴリ名" autoFocus />
              <button className="primary-button" type="submit" disabled={!newName.trim() || isSaving}>追加</button>
            </div>
          </label>
        </form>

        {message && <p className="form-error" role="alert">{message}</p>}
        <div className="category-list">
          {categories.map((category) => {
            const count = entryCount(category.id)
            const isEditing = editingId === category.id
            return (
              <div className="category-row" key={category.id}>
                {isEditing ? (
                  <input className="category-edit-input" value={editingName} onChange={(event) => setEditingName(event.target.value)} />
                ) : (
                  <div><strong>{category.name}</strong><span>{count}件</span></div>
                )}
                <div className="row-actions">
                  {isEditing ? (
                    <>
                      <button type="button" onClick={() => setEditingId(undefined)}>取消</button>
                      <button type="button" onClick={() => void handleRename(category)} disabled={isSaving}>保存</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => { setEditingId(category.id); setEditingName(category.name) }}>編集</button>
                      <button className="danger-text" type="button" onClick={() => void handleRemove(category)} disabled={count > 0 || categories.length <= 1} title={count > 0 ? '使用中のカテゴリです' : undefined}>削除</button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}
