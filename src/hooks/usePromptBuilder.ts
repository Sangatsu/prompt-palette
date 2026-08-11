import { useMemo, useState } from 'react'
import type { EnglishOption, PromptDictionaryEntry, PromptPreset } from '../types/dictionary'
import type { PromptItem } from '../types/prompt'

export const usePromptBuilder = () => {
  const [items, setItems] = useState<PromptItem[]>([])

  const addOption = (entry: PromptDictionaryEntry, option: EnglishOption) => {
    setItems((current) => {
      const alreadySelected = current.some((item) => (
        item.sourceEntryId === entry.id && item.sourceOptionId === option.id
      ))
      if (alreadySelected) return current

      return [...current, {
        id: crypto.randomUUID(),
        sourceEntryId: entry.id,
        sourceOptionId: option.id,
        japanese: entry.japanese,
        english: option.english,
        addedAt: new Date().toISOString(),
      }]
    })
  }

  const isSelected = (entryId: string, optionId: string) => items.some((item) => (
    item.sourceEntryId === entryId && item.sourceOptionId === optionId
  ))

  const addPreset = (preset: PromptPreset) => {
    const collectNewTags = (current: PromptItem[]) => {
      const existingTags = new Set(current.map((item) => item.english.trim().toLocaleLowerCase()))
      return preset.tags.filter((tag) => {
        const key = tag.trim().toLocaleLowerCase()
        if (existingTags.has(key)) return false
        existingTags.add(key)
        return true
      })
    }
    const tagsToAdd = collectNewTags(items)
    setItems((current) => {
      const nextItems = collectNewTags(current).map((tag) => ({
        id: crypto.randomUUID(),
        sourcePresetId: preset.id,
        japanese: preset.name,
        english: tag,
        addedAt: new Date().toISOString(),
      }))
      return [...current, ...nextItems]
    })
    return { added: tagsToAdd.length, skipped: preset.tags.length - tagsToAdd.length }
  }

  const removeItem = (id: string) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }

  const moveItem = (id: string, direction: 'up' | 'down') => {
    setItems((current) => {
      const currentIndex = current.findIndex((item) => item.id === id)
      if (currentIndex < 0) return current

      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
      if (targetIndex < 0 || targetIndex >= current.length) return current

      const next = [...current]
      const [movedItem] = next.splice(currentIndex, 1)
      next.splice(targetIndex, 0, movedItem)
      return next
    })
  }

  const clearItems = () => setItems([])

  const promptText = useMemo(() => items.map((item) => item.english).join(', '), [items])

  return { items, promptText, addOption, addPreset, isSelected, removeItem, moveItem, clearItems }
}
