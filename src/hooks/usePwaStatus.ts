import { useEffect, useState } from 'react'
import {
  getServiceWorkerState,
  subscribeToServiceWorker,
  type ServiceWorkerState,
} from '../pwa/serviceWorker'

export const usePwaStatus = () => {
  const [serviceWorkerState, setServiceWorkerState] = useState<ServiceWorkerState>(getServiceWorkerState)
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    const unsubscribe = subscribeToServiceWorker(setServiceWorkerState)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      unsubscribe()
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return { isOnline, serviceWorkerState }
}
