import type { Category, PromptDictionaryEntry, PromptPreset } from '../types/dictionary'
import { getDatabase } from './database'

export const dictionaryRepository = {
  async getAll(): Promise<PromptDictionaryEntry[]> {
    return (await getDatabase()).getAll('entries')
  },

  async get(id: string): Promise<PromptDictionaryEntry | undefined> {
    return (await getDatabase()).get('entries', id)
  },

  async save(entry: PromptDictionaryEntry): Promise<void> {
    await (await getDatabase()).put('entries', entry)
  },

  async saveAll(entries: PromptDictionaryEntry[]): Promise<void> {
    const database = await getDatabase()
    const transaction = database.transaction('entries', 'readwrite')
    await Promise.all(entries.map((entry) => transaction.store.put(entry)))
    await transaction.done
  },

  async remove(id: string): Promise<void> {
    await (await getDatabase()).delete('entries', id)
  },

  async replaceAll(entries: PromptDictionaryEntry[]): Promise<void> {
    const database = await getDatabase()
    const transaction = database.transaction('entries', 'readwrite')
    await transaction.store.clear()
    await Promise.all(entries.map((entry) => transaction.store.put(entry)))
    await transaction.done
  },
}

export const presetRepository = {
  async getAll(): Promise<PromptPreset[]> {
    return (await getDatabase()).getAllFromIndex('presets', 'by-updated-at')
  },

  async save(preset: PromptPreset): Promise<void> {
    await (await getDatabase()).put('presets', preset)
  },

  async remove(id: string): Promise<void> {
    await (await getDatabase()).delete('presets', id)
  },
}

export const categoryRepository = {
  async getAll(): Promise<Category[]> {
    return (await getDatabase()).getAllFromIndex('categories', 'by-order')
  },

  async save(category: Category): Promise<void> {
    await (await getDatabase()).put('categories', category)
  },

  async remove(id: string): Promise<void> {
    const database = await getDatabase()
    const usedEntries = await database.getAllFromIndex('entries', 'by-category', id)

    if (usedEntries.length > 0) {
      throw new Error('CATEGORY_IN_USE')
    }

    await database.delete('categories', id)
  },

  async saveAll(categories: Category[]): Promise<void> {
    const database = await getDatabase()
    const transaction = database.transaction('categories', 'readwrite')
    await Promise.all(categories.map((category) => transaction.store.put(category)))
    await transaction.done
  },
}
