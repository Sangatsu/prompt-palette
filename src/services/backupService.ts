import { backupRepository } from '../storage/backupRepository'
import { categoryRepository, dictionaryRepository } from '../storage/dictionaryRepository'
import type { BackupData, ImportMode } from '../types/backup'
import type { Category, EnglishOption, PromptDictionaryEntry } from '../types/dictionary'

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
)

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const isOptionalString = (value: unknown) => value === undefined || typeof value === 'string'
const isIsoDate = (value: unknown): value is string => isNonEmptyString(value) && !Number.isNaN(Date.parse(value))

const isEnglishOption = (value: unknown): value is EnglishOption => (
  isRecord(value)
  && isNonEmptyString(value.id)
  && isNonEmptyString(value.english)
  && isOptionalString(value.meaning)
  && isOptionalString(value.memo)
)

const isDictionaryEntry = (value: unknown): value is PromptDictionaryEntry => (
  isRecord(value)
  && isNonEmptyString(value.id)
  && isNonEmptyString(value.japanese)
  && isNonEmptyString(value.categoryId)
  && Array.isArray(value.aliases)
  && value.aliases.every((alias) => typeof alias === 'string')
  && Array.isArray(value.englishOptions)
  && value.englishOptions.length > 0
  && value.englishOptions.every(isEnglishOption)
  && isOptionalString(value.memo)
  && isIsoDate(value.createdAt)
  && isIsoDate(value.updatedAt)
)

const isCategory = (value: unknown): value is Category => (
  isRecord(value)
  && isNonEmptyString(value.id)
  && isNonEmptyString(value.name)
  && typeof value.order === 'number'
  && Number.isFinite(value.order)
  && isIsoDate(value.createdAt)
  && isIsoDate(value.updatedAt)
)

const hasUniqueIds = <T extends { id: string }>(values: T[]) => new Set(values.map((value) => value.id)).size === values.length

export const parseBackupJson = (text: string): BackupData => {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('INVALID_JSON')
  }

  if (!isRecord(parsed) || parsed.schemaVersion !== 1 || !isIsoDate(parsed.exportedAt)) {
    throw new Error('UNSUPPORTED_BACKUP')
  }
  if (!Array.isArray(parsed.entries) || !parsed.entries.every(isDictionaryEntry)) {
    throw new Error('INVALID_ENTRIES')
  }
  if (!Array.isArray(parsed.categories) || parsed.categories.length === 0 || !parsed.categories.every(isCategory)) {
    throw new Error('INVALID_CATEGORIES')
  }
  if (!hasUniqueIds(parsed.entries) || !hasUniqueIds(parsed.categories)) {
    throw new Error('DUPLICATE_IDS')
  }

  const categoryIds = new Set(parsed.categories.map((category) => category.id))
  if (parsed.entries.some((entry) => !categoryIds.has(entry.categoryId))) {
    throw new Error('MISSING_CATEGORY')
  }

  return parsed as BackupData
}

export const createBackup = async (): Promise<BackupData> => {
  const [entries, categories] = await Promise.all([
    dictionaryRepository.getAll(),
    categoryRepository.getAll(),
  ])

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    entries,
    categories,
  }
}

const mergeByUpdatedAt = <T extends { id: string; updatedAt: string }>(local: T[], imported: T[]) => {
  const merged = new Map(local.map((item) => [item.id, item]))
  imported.forEach((item) => {
    const current = merged.get(item.id)
    if (!current || item.updatedAt > current.updatedAt) merged.set(item.id, item)
  })
  return [...merged.values()]
}

export const importBackup = async (backup: BackupData, mode: ImportMode) => {
  if (mode === 'replace') {
    await backupRepository.replace(backup.entries, [...backup.categories].sort((a, b) => a.order - b.order))
    return
  }

  const [localEntries, localCategories] = await Promise.all([
    dictionaryRepository.getAll(),
    categoryRepository.getAll(),
  ])
  const mergedEntries = mergeByUpdatedAt(localEntries, backup.entries)
  const mergedCategories = mergeByUpdatedAt(localCategories, backup.categories).sort((a, b) => a.order - b.order)
  await backupRepository.replace(mergedEntries, mergedCategories)
}
