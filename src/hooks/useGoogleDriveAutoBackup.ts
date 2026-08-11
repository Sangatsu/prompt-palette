import { useCallback, useEffect, useRef, useState } from 'react'
import {
  authorizeGoogleDrive,
  backupToGoogleDrive,
  disconnectGoogleDrive,
  GoogleDriveError,
  hasGoogleDriveAuthorization,
  initializeGoogleDrive,
} from '../services/googleDriveService'
import type { BackupData } from '../types/backup'

const AUTO_BACKUP_ENABLED_KEY = 'prompt-palette:google-drive-auto-backup'
const LAST_BACKUP_KEY = 'prompt-palette:last-google-drive-backup'
const LAST_SYNCED_REVISION_KEY = 'prompt-palette:last-google-drive-revision'

export type GoogleDriveBackupStatus =
  | 'off'
  | 'pending'
  | 'syncing'
  | 'synced'
  | 'reconnect'
  | 'offline'
  | 'error'

export type GoogleDriveBackupResult = {
  backup: BackupData
  backedUpAt: string
}

type Options = {
  dataRevision: string
  isDataReady: boolean
  onCreateBackup: () => Promise<BackupData>
}

export type GoogleDriveBackupController = {
  enabled: boolean
  status: GoogleDriveBackupStatus
  lastBackupAt: string
  isAuthorized: boolean
  enable: () => Promise<GoogleDriveBackupResult | undefined>
  disable: () => void
  connect: () => Promise<void>
  disconnect: () => Promise<void>
  syncNow: (force?: boolean) => Promise<GoogleDriveBackupResult | undefined>
}

export const useGoogleDriveAutoBackup = ({ dataRevision, isDataReady, onCreateBackup }: Options): GoogleDriveBackupController => {
  const [enabled, setEnabled] = useState(() => localStorage.getItem(AUTO_BACKUP_ENABLED_KEY) === 'true')
  const [status, setStatus] = useState<GoogleDriveBackupStatus>(enabled ? 'pending' : 'off')
  const [lastBackupAt, setLastBackupAt] = useState(() => localStorage.getItem(LAST_BACKUP_KEY) ?? '')
  const [isAuthorized, setIsAuthorized] = useState(hasGoogleDriveAuthorization)
  const syncPromise = useRef<Promise<GoogleDriveBackupResult | undefined> | undefined>(undefined)
  const latestRevision = useRef(dataRevision)
  const enabledRef = useRef(enabled)

  latestRevision.current = dataRevision
  enabledRef.current = enabled

  const connect = useCallback(async () => {
    await initializeGoogleDrive()
    await authorizeGoogleDrive()
    setIsAuthorized(true)
  }, [])

  const disconnect = useCallback(async () => {
    await disconnectGoogleDrive()
    setIsAuthorized(false)
    if (enabledRef.current) setStatus('reconnect')
  }, [])

  const syncNow = useCallback(async (force = false) => {
    if (syncPromise.current) return syncPromise.current
    if (!force && !enabledRef.current) return undefined

    const task = (async () => {
      if (!navigator.onLine) {
        setStatus('offline')
        return undefined
      }

      if (!hasGoogleDriveAuthorization()) {
        setIsAuthorized(false)
        setStatus('reconnect')
        return undefined
      }

      setStatus('syncing')
      try {
        const revisionAtStart = latestRevision.current
        const backup = await onCreateBackup()
        const file = await backupToGoogleDrive(backup)
        const backedUpAt = file.modifiedTime ?? new Date().toISOString()
        localStorage.setItem(LAST_BACKUP_KEY, backedUpAt)
        localStorage.setItem(LAST_SYNCED_REVISION_KEY, revisionAtStart)
        setLastBackupAt(backedUpAt)
        setIsAuthorized(true)
        setStatus(enabledRef.current
          ? latestRevision.current === revisionAtStart ? 'synced' : 'pending'
          : 'off')
        return { backup, backedUpAt }
      } catch (error) {
        if (error instanceof GoogleDriveError) {
          if (error.code === 'OFFLINE') setStatus('offline')
          else if (error.code === 'AUTH_EXPIRED') {
            setIsAuthorized(false)
            setStatus('reconnect')
          } else setStatus('error')
        } else {
          setStatus('error')
        }
        throw error
      }
    })()

    syncPromise.current = task
    try {
      return await task
    } finally {
      syncPromise.current = undefined
    }
  }, [onCreateBackup])

  const enable = useCallback(async () => {
    localStorage.setItem(AUTO_BACKUP_ENABLED_KEY, 'true')
    enabledRef.current = true
    setEnabled(true)
    setStatus('pending')
    try {
      await connect()
      return syncNow(true)
    } catch (error) {
      setIsAuthorized(false)
      setStatus(error instanceof GoogleDriveError && error.code === 'OFFLINE' ? 'offline' : 'reconnect')
      throw error
    }
  }, [connect, syncNow])

  const disable = useCallback(() => {
    localStorage.setItem(AUTO_BACKUP_ENABLED_KEY, 'false')
    enabledRef.current = false
    setEnabled(false)
    setStatus('off')
  }, [])

  useEffect(() => {
    if (!enabled || !isDataReady) return
    if (status === 'syncing' || status === 'error') return
    if (localStorage.getItem(LAST_SYNCED_REVISION_KEY) === dataRevision) {
      setStatus('synced')
      return
    }
    if (!navigator.onLine) {
      setStatus('offline')
      return
    }
    if (!hasGoogleDriveAuthorization()) {
      setIsAuthorized(false)
      setStatus('reconnect')
      return
    }

    setStatus('pending')
    const timer = window.setTimeout(() => void syncNow().catch(() => undefined), 1800)
    return () => window.clearTimeout(timer)
  }, [dataRevision, enabled, isDataReady, status, syncNow])

  useEffect(() => {
    const resume = () => {
      if (!enabledRef.current || !isDataReady) return
      if (document.visibilityState !== 'visible' || !navigator.onLine) return
      if (localStorage.getItem(LAST_SYNCED_REVISION_KEY) !== latestRevision.current) {
        void syncNow().catch(() => undefined)
      }
    }
    const handleOffline = () => enabledRef.current && setStatus('offline')

    window.addEventListener('online', resume)
    window.addEventListener('offline', handleOffline)
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.removeEventListener('online', resume)
      window.removeEventListener('offline', handleOffline)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [isDataReady, syncNow])

  return { enabled, status, lastBackupAt, isAuthorized, enable, disable, connect, disconnect, syncNow }
}
