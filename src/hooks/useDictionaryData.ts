import { useCallback, useEffect, useState } from 'react'
import { categoryRepository, dictionaryRepository, presetRepository } from '../storage/dictionaryRepository'
import { initializeStorage } from '../storage/initializeStorage'
import type { Category, EnglishOption, PromptDictionaryEntry, PromptPreset } from '../types/dictionary'
import { createBackup, importBackup } from '../services/backupService'
import type { BackupData, ImportMode } from '../types/backup'

export type EntryInput = {
  japanese: string
  categoryId: string
  aliases: string[]
  englishOptions: Array<Omit<EnglishOption, 'id'> & { id?: string }>
  memo?: string
}

export type PresetInput = {
  name: string
  aliases: string[]
  tags: string[]
  memo?: string
}

type DictionaryState = {
  status: 'loading' | 'ready' | 'error'
  entries: PromptDictionaryEntry[]
  presets: PromptPreset[]
  categories: Category[]
}

const initialState: DictionaryState = {
  status: 'loading',
  entries: [],
  presets: [],
  categories: [],
}

const DATA_REVISION_KEY = 'prompt-palette:data-revision'

const sortEntries = (entries: PromptDictionaryEntry[]) =>
  [...entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

const sortPresets = (presets: PromptPreset[]) =>
  [...presets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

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
  const [dataRevision, setDataRevision] = useState(() => localStorage.getItem(DATA_REVISION_KEY) ?? 'initial')

  const markDataChanged = () => {
    const revision = `${Date.now()}-${crypto.randomUUID()}`
    localStorage.setItem(DATA_REVISION_KEY, revision)
    setDataRevision(revision)
  }

  const reload = useCallback(async () => {
    const [entries, presets, categories] = await Promise.all([
      dictionaryRepository.getAll(),
      presetRepository.getAll(),
      categoryRepository.getAll(),
    ])
    setState({ status: 'ready', entries: sortEntries(entries), presets: sortPresets(presets), categories })
  }, [])

  useEffect(() => {
    let active = true

    const prepare = async () => {
      try {
        await initializeStorage()
        const [entries, presets, categories] = await Promise.all([
          dictionaryRepository.getAll(),
          presetRepository.getAll(),
          categoryRepository.getAll(),
        ])
        if (active) {
          setState({ status: 'ready', entries: sortEntries(entries), presets: sortPresets(presets), categories })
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
    markDataChanged()
    await reload()
  }

  const saveEntries = async (inputs: EntryInput[]) => {
    await dictionaryRepository.saveAll(inputs.map((input) => createEntry(input)))
    markDataChanged()
    await reload()
  }

  const savePreset = async (input: PresetInput, existing?: PromptPreset) => {
    const now = new Date().toISOString()
    await presetRepository.save({
      id: existing?.id ?? crypto.randomUUID(),
      name: input.name.trim(),
      aliases: input.aliases.map((alias) => alias.trim()).filter(Boolean),
      tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
      memo: input.memo?.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    })
    markDataChanged()
    await reload()
  }

  const removePreset = async (id: string) => {
    await presetRepository.remove(id)
    markDataChanged()
    await reload()
  }

  const removeEntry = async (id: string) => {
    await dictionaryRepository.remove(id)
    markDataChanged()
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
    markDataChanged()
    await reload()
  }

  const removeCategory = async (id: string) => {
    if (state.categories.length <= 1) throw new Error('LAST_CATEGORY')
    await categoryRepository.remove(id)
    markDataChanged()
    await reload()
  }

  const restoreBackup = async (backup: BackupData, mode: ImportMode) => {
    await importBackup(backup, mode)
    markDataChanged()
    await reload()
  }

  return {
    ...state,
    dataRevision,
    reload,
    saveEntry,
    saveEntries,
    savePreset,
    removePreset,
    removeEntry,
    saveCategory,
    removeCategory,
    createBackup,
    restoreBackup,
  }
}
