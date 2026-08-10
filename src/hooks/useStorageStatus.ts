import { useEffect, useState } from 'react'
import { categoryRepository, dictionaryRepository } from '../storage/dictionaryRepository'
import { initializeStorage } from '../storage/initializeStorage'

type StorageStatus =
  | { state: 'loading'; entryCount: 0; categoryCount: 0 }
  | { state: 'ready'; entryCount: number; categoryCount: number }
  | { state: 'error'; entryCount: 0; categoryCount: 0 }

export const useStorageStatus = (): StorageStatus => {
  const [status, setStatus] = useState<StorageStatus>({
    state: 'loading',
    entryCount: 0,
    categoryCount: 0,
  })

  useEffect(() => {
    let active = true

    const prepare = async () => {
      try {
        await initializeStorage()
        const [entries, categories] = await Promise.all([
          dictionaryRepository.getAll(),
          categoryRepository.getAll(),
        ])
        if (active) {
          setStatus({ state: 'ready', entryCount: entries.length, categoryCount: categories.length })
        }
      } catch {
        if (active) setStatus({ state: 'error', entryCount: 0, categoryCount: 0 })
      }
    }

    void prepare()
    return () => {
      active = false
    }
  }, [])

  return status
}
