export const normalizePromptTag = (tag: string) => tag.trim().replace(/\s+/g, ' ')

export const promptTagKey = (tag: string) => normalizePromptTag(tag).toLocaleLowerCase()

export const parsePromptTags = (value: string) => {
  const seen = new Set<string>()
  return value
    .split(/[,，、\n\r]+/)
    .map(normalizePromptTag)
    .filter((tag) => {
      const key = promptTagKey(tag)
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
}
