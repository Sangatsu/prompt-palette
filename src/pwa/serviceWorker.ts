import { registerSW } from 'virtual:pwa-register'

export type ServiceWorkerState = 'idle' | 'offline-ready' | 'update-available'

let state: ServiceWorkerState = 'idle'
let isRegistered = false
let updateServiceWorker: ((reloadPage?: boolean) => Promise<void>) | undefined
const listeners = new Set<(nextState: ServiceWorkerState) => void>()

const setState = (nextState: ServiceWorkerState) => {
  state = nextState
  listeners.forEach((listener) => listener(state))
}

export const registerAppServiceWorker = () => {
  if (isRegistered) return
  isRegistered = true

  updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh: () => setState('update-available'),
    onOfflineReady: () => setState('offline-ready'),
    onRegisterError: (error) => console.error('Service worker registration failed', error),
  })
}

export const getServiceWorkerState = () => state

export const subscribeToServiceWorker = (listener: (nextState: ServiceWorkerState) => void) => {
  listeners.add(listener)
  listener(state)
  return () => listeners.delete(listener)
}

export const dismissServiceWorkerNotice = () => setState('idle')

export const applyServiceWorkerUpdate = async () => {
  await updateServiceWorker?.(true)
}
