import { useCallback, useEffect, useState } from 'react'
import { categoryRepository, dictionaryRepository } from '../storage/dictionaryRepository'
import { initializeStorage } from '../storage/initializeStorage'
import type { Category, EnglishOption, PromptDictionaryEntry } from '../types/dictionary'
import { createBackup, importBackup } from '../services/backupService'
import type { BackupData, ImportMode } from '../types/backup'

export type EntryInput = {
  japanese: string
  categoryId: string
  aliases: string[]
  englishOptions: Array<Omit<EnglishOption, 'id'> & { id?: string }>
  memo?: string
}

type DictionaryState = {
  status: 'loading' | 'ready' | 'error'
  entries: PromptDictionaryEntry[]
  categories: Category[]
}

const initialState: DictionaryState = {
  status: 'loading',
  entries: [],
  categories: [],
}

const sortEntries = (entries: PromptDictionaryEntry[]) =>
  [...entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

const createEntry = (input: EntryInput, existing?: PromptDictionaryEntry): PromptDictionaryEntry => {
  const now = new Date().toISOString()
  return {
    id: existing?.id ?? crypto.randomUUID(),
    japanese: input.japanese.trim(),
    categoryId: input.categoryId,
    aliases: input.aliases.map((alias) => alias.trim()).filter(Boolean),
    englishOptions: input.englishOptions.map((option) => ({
      id: option.id ?? crypto.randomUUID(),
      english: option.english.trim(),
      meaning: option.meaning?.trim() || undefined,
      memo: option.memo?.trim() || undefined,
    })),
    memo: input.memo?.trim() || undefined,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
}

export const useDictionaryData = () => {
  const [state, setState] = useState<DictionaryState>(initialState)

  const reload = useCallback(async () => {
    const [entries, categories] = await Promise.all([
      dictionaryRepository.getAll(),
      categoryRepository.getAll(),
    ])
    setState({ status: 'ready', entries: sortEntries(entries), categories })
  }, [])

  useEffect(() => {
    let active = true

    const prepare = async () => {
      try {
        await initializeStorage()
        const [entries, categories] = await Promise.all([
          dictionaryRepository.getAll(),
          categoryRepository.getAll(),
        ])
        if (active) {
          setState({ status: 'ready', entries: sortEntries(entries), categories })
        }
      } catch {
        if (active) setState((current) => ({ ...current, status: 'error' }))
      }
    }

    void prepare()
    return () => {
      active = false
    }
  }, [])

  const saveEntry = async (input: EntryInput, existing?: PromptDictionaryEntry) => {
    await dictionaryRepository.save(createEntry(input, existing))
    await reload()
  }

  const saveEntries = async (inputs: EntryInput[]) => {
    await dictionaryRepository.saveAll(inputs.map((input) => createEntry(input)))
    await reload()
  }

  const removeEntry = async (id: string) => {
    await dictionaryRepository.remove(id)
    await reload()
  }

  const saveCategory = async (name: string, existing?: Category) => {
    const normalizedName = name.trim()
    if (!normalizedName) throw new Error('CATEGORY_NAME_REQUIRED')
    if (state.categories.some((category) => category.id !== existing?.id && category.name === normalizedName)) {
      throw new Error('CATEGORY_NAME_DUPLICATED')
    }

    const now = new Date().toISOString()
    await categoryRepository.save({
      id: existing?.id ?? crypto.randomUUID(),
      name: normalizedName,
      order: existing?.order ?? state.categories.length,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    })
    await reload()
  }

  const removeCategory = async (id: string) => {
    if (state.categories.length <= 1) throw new Error('LAST_CATEGORY')
    await categoryRepository.remove(id)
    await reload()
  }

  const restoreBackup = async (backup: BackupData, mode: ImportMode) => {
    await importBackup(backup, mode)
    await reload()
  }

  return {
    ...state,
    reload,
    saveEntry,
    saveEntries,
    removeEntry,
    saveCategory,
    removeCategory,
    createBackup,
    restoreBackup,
  }
}
