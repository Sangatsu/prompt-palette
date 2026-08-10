import type { Category } from '../types/dictionary'

const categoryNames = [
  '人物',
  '顔・表情',
  '髪',
  '服装',
  'ポーズ',
  '手・足',
  '構図',
  '視線',
  '背景',
  '小物',
  'ライティング',
  '画風',
  '品質',
  'その他',
]

export const createDefaultCategories = (): Category[] => {
  const now = new Date().toISOString()

  return categoryNames.map((name, index) => ({
    id: `default-${index + 1}`,
    name,
    order: index,
    createdAt: now,
    updatedAt: now,
  }))
}
