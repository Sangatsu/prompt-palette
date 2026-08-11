import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Category, PromptDictionaryEntry, PromptPreset } from '../types/dictionary'

interface PromptPaletteDatabase extends DBSchema {
  entries: {
    key: string
    value: PromptDictionaryEntry
    indexes: { 'by-category': string; 'by-updated-at': string }
  }
  categories: {
    key: string
    value: Category
    indexes: { 'by-order': number }
  }
  presets: {
    key: string
    value: PromptPreset
    indexes: { 'by-updated-at': string }
  }
  metadata: {
    key: string
    value: { key: string; value: string }
  }
}

let databasePromise: Promise<IDBPDatabase<PromptPaletteDatabase>> | undefined

export const getDatabase = () => {
  databasePromise ??= openDB<PromptPaletteDatabase>('prompt-palette', 2, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        const entries = database.createObjectStore('entries', { keyPath: 'id' })
        entries.createIndex('by-category', 'categoryId')
        entries.createIndex('by-updated-at', 'updatedAt')

        const categories = database.createObjectStore('categories', { keyPath: 'id' })
        categories.createIndex('by-order', 'order')
        database.createObjectStore('metadata', { keyPath: 'key' })
      }
      if (oldVersion < 2) {
        const presets = database.createObjectStore('presets', { keyPath: 'id' })
        presets.createIndex('by-updated-at', 'updatedAt')
      }
    },
  })

  return databasePromise
}
