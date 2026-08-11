import type { Category, PromptDictionaryEntry, PromptPreset } from './dictionary'

export type BackupData = {
  schemaVersion: 2
  exportedAt: string
  entries: PromptDictionaryEntry[]
  presets: PromptPreset[]
  categories: Category[]
}

export type ImportMode = 'replace' | 'merge'
