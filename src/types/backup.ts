import type { Category, PromptDictionaryEntry } from './dictionary'

export type BackupData = {
  schemaVersion: 1
  exportedAt: string
  entries: PromptDictionaryEntry[]
  categories: Category[]
}

export type ImportMode = 'replace' | 'merge'
