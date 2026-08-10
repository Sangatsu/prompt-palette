import type { PromptDictionaryEntry } from '../../types/dictionary'

const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase('ja-JP').trim()

export const searchDictionary = (entries: PromptDictionaryEntry[], query: string) => {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return entries

  return entries.filter((entry) => {
    const searchableText = normalize([entry.japanese, ...entry.aliases].join(' '))
    return terms.every((term) => searchableText.includes(term))
  })
}
