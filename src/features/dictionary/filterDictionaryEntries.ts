import type { PromptDictionaryEntry } from '../../types/dictionary'

const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().trim()

export const filterDictionaryEntries = (
  entries: PromptDictionaryEntry[],
  query: string,
  categoryId: string,
) => {
  const terms = normalize(query).split(/\s+/).filter(Boolean)

  return entries.filter((entry) => {
    if (categoryId && entry.categoryId !== categoryId) return false
    if (terms.length === 0) return true

    const searchableText = normalize([
      entry.japanese,
      ...entry.aliases,
      entry.memo ?? '',
      ...entry.englishOptions.flatMap((option) => [
        option.english,
        option.meaning ?? '',
        option.memo ?? '',
      ]),
    ].join(' '))

    return terms.every((term) => searchableText.includes(term))
  })
}
