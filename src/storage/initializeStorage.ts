import { createDefaultCategories } from '../constants/defaultCategories'
import { categoryRepository } from './dictionaryRepository'

export const initializeStorage = async () => {
  const categories = await categoryRepository.getAll()
  if (categories.length === 0) {
    await categoryRepository.saveAll(createDefaultCategories())
  }
}
