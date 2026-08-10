import type { Category, PromptDictionaryEntry } from '../types/dictionary'
import { getDatabase } from './database'

export const backupRepository = {
  async replace(entries: PromptDictionaryEntry[], categories: Category[]) {
    const database = await getDatabase()
    const transaction = database.transaction(['entries', 'categories'], 'readwrite')
    const entryStore = transaction.objectStore('entries')
    const categoryStore = transaction.objectStore('categories')

    await Promise.all([entryStore.clear(), categoryStore.clear()])
    await Promise.all([
      ...entries.map((entry) => entryStore.put(entry)),
      ...categories.map((category) => categoryStore.put(category)),
    ])
    await transaction.done
  },
}
