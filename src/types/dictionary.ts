export type EnglishOption = {
  id: string
  english: string
  meaning?: string
  memo?: string
}

export type PromptDictionaryEntry = {
  id: string
  japanese: string
  categoryId: string
  aliases: string[]
  englishOptions: EnglishOption[]
  memo?: string
  createdAt: string
  updatedAt: string
}

export type PromptPreset = {
  id: string
  name: string
  aliases: string[]
  tags: string[]
  memo?: string
  createdAt: string
  updatedAt: string
}

export type Category = {
  id: string
  name: string
  order: number
  createdAt: string
  updatedAt: string
}
