import { useMemo, useState } from 'react'
import type { EnglishOption, PromptDictionaryEntry } from '../types/dictionary'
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

  const promptText = useMemo(() => items.map((item) => item.english).join(', '), [items])

  return { items, promptText, addOption, isSelected }
}
