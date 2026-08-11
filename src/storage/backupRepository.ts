import type { Category, PromptDictionaryEntry, PromptPreset } from '../types/dictionary'
import { getDatabase } from './database'

export const backupRepository = {
  async replace(entries: PromptDictionaryEntry[], presets: PromptPreset[], categories: Category[]) {
    const database = await getDatabase()
    const transaction = database.transaction(['entries', 'presets', 'categories'], 'readwrite')
    const entryStore = transaction.objectStore('entries')
    const presetStore = transaction.objectStore('presets')
    const categoryStore = transaction.objectStore('categories')

    await Promise.all([entryStore.clear(), presetStore.clear(), categoryStore.clear()])
    await Promise.all([
      ...entries.map((entry) => entryStore.put(entry)),
      ...presets.map((preset) => presetStore.put(preset)),
      ...categories.map((category) => categoryStore.put(category)),
    ])
    await transaction.done
  },
}
