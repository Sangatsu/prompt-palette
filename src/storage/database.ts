import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Category, PromptDictionaryEntry } from '../types/dictionary'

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
  metadata: {
    key: string
    value: { key: string; value: string }
  }
}

let databasePromise: Promise<IDBPDatabase<PromptPaletteDatabase>> | undefined

export const getDatabase = () => {
  databasePromise ??= openDB<PromptPaletteDatabase>('prompt-palette', 1, {
    upgrade(database) {
      const entries = database.createObjectStore('entries', { keyPath: 'id' })
      entries.createIndex('by-category', 'categoryId')
      entries.createIndex('by-updated-at', 'updatedAt')

      const categories = database.createObjectStore('categories', { keyPath: 'id' })
      categories.createIndex('by-order', 'order')
      database.createObjectStore('metadata', { keyPath: 'key' })
    },
  })

  return databasePromise
}
