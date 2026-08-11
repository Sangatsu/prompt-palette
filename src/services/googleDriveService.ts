import {
  GOOGLE_CLIENT_ID,
  GOOGLE_DRIVE_BACKUP_FILE_NAME,
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_DRIVE_SCOPE,
} from '../config/googleDrive'
import { parseBackupJson } from './backupService'
import type { BackupData } from '../types/backup'

type TokenResponse = {
  access_token?: string
  expires_in?: number
  error?: string
  error_description?: string
}

type TokenClient = {
  callback: (response: TokenResponse) => void
  requestAccessToken: (options?: { prompt?: string }) => void
}

type GoogleIdentityServices = {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string
        scope: string
        callback: (response: TokenResponse) => void
        error_callback?: (error: { type?: string }) => void
      }) => TokenClient
      revoke: (token: string, callback: () => void) => void
    }
  }
}

type DriveFile = {
  id: string
  name: string
  modifiedTime?: string
}

type DriveFileList = {
  files?: DriveFile[]
}

export type GoogleDriveErrorCode =
  | 'OFFLINE'
  | 'GIS_UNAVAILABLE'
  | 'AUTH_DENIED'
  | 'AUTH_EXPIRED'
  | 'API_ERROR'
  | 'BACKUP_NOT_FOUND'
  | 'INVALID_BACKUP'

export class GoogleDriveError extends Error {
  constructor(public readonly code: GoogleDriveErrorCode) {
    super(code)
  }
}

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder'

let scriptPromise: Promise<void> | undefined
let tokenClient: TokenClient | undefined
const SESSION_ACCESS_TOKEN_KEY = 'prompt-palette:google-drive-access-token'
const SESSION_TOKEN_EXPIRY_KEY = 'prompt-palette:google-drive-token-expiry'

let accessToken = sessionStorage.getItem(SESSION_ACCESS_TOKEN_KEY) ?? undefined
let tokenExpiresAt = Number(sessionStorage.getItem(SESSION_TOKEN_EXPIRY_KEY) ?? 0)
let tokenRequestReject: ((reason?: unknown) => void) | undefined

const googleIdentity = () => (window as Window & { google?: GoogleIdentityServices }).google

const ensureOnline = () => {
  if (!navigator.onLine) throw new GoogleDriveError('OFFLINE')
}

const clearAccessToken = () => {
  accessToken = undefined
  tokenExpiresAt = 0
  sessionStorage.removeItem(SESSION_ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(SESSION_TOKEN_EXPIRY_KEY)
}

const storeAccessToken = (token: string, expiresIn: number) => {
  accessToken = token
  tokenExpiresAt = Date.now() + expiresIn * 1000
  sessionStorage.setItem(SESSION_ACCESS_TOKEN_KEY, token)
  sessionStorage.setItem(SESSION_TOKEN_EXPIRY_KEY, String(tokenExpiresAt))
}

export const hasGoogleDriveAuthorization = () => Boolean(
  accessToken && Date.now() < tokenExpiresAt - 30_000,
)

export const initializeGoogleDrive = () => {
  if (googleIdentity()) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`)
    const script = existing ?? document.createElement('script')

    const handleLoad = () => googleIdentity() ? resolve() : reject(new GoogleDriveError('GIS_UNAVAILABLE'))
    const handleError = () => reject(new GoogleDriveError('GIS_UNAVAILABLE'))
    script.addEventListener('load', handleLoad, { once: true })
    script.addEventListener('error', handleError, { once: true })

    if (!existing) {
      script.src = GIS_SCRIPT_URL
      script.async = true
      document.head.appendChild(script)
    }
  }).catch((error) => {
    scriptPromise = undefined
    throw error
  })

  return scriptPromise
}

const getTokenClient = () => {
  const identity = googleIdentity()
  if (!identity) throw new GoogleDriveError('GIS_UNAVAILABLE')
  if (!tokenClient) {
    tokenClient = identity.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_DRIVE_SCOPE,
      callback: () => undefined,
      error_callback: () => {
        tokenRequestReject?.(new GoogleDriveError('AUTH_DENIED'))
        tokenRequestReject = undefined
      },
    })
  }
  return tokenClient
}

export const authorizeGoogleDrive = () => {
  ensureOnline()
  if (hasGoogleDriveAuthorization()) return Promise.resolve()

  return new Promise<void>((resolve, reject) => {
    const client = getTokenClient()
    tokenRequestReject = reject
    client.callback = (response) => {
      tokenRequestReject = undefined
      if (response.error || !response.access_token) {
        reject(new GoogleDriveError('AUTH_DENIED'))
        return
      }
      storeAccessToken(response.access_token, response.expires_in ?? 3600)
      resolve()
    }
    client.requestAccessToken({ prompt: accessToken ? '' : 'consent' })
  })
}

export const disconnectGoogleDrive = () => new Promise<void>((resolve) => {
  const identity = googleIdentity()
  if (!identity || !accessToken) {
    clearAccessToken()
    resolve()
    return
  }
  identity.accounts.oauth2.revoke(accessToken, () => {
    clearAccessToken()
    resolve()
  })
})

const driveFetch = async (url: string, init: RequestInit = {}) => {
  ensureOnline()
  if (!accessToken || Date.now() >= tokenExpiresAt) throw new GoogleDriveError('AUTH_EXPIRED')

  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...init.headers,
    },
  })

  if (response.status === 401) {
    clearAccessToken()
    throw new GoogleDriveError('AUTH_EXPIRED')
  }
  if (!response.ok) throw new GoogleDriveError('API_ERROR')
  return response
}

const escapeQueryValue = (value: string) => value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")

const listFiles = async (query: string) => {
  const params = new URLSearchParams({
    q: query,
    spaces: 'drive',
    orderBy: 'modifiedTime desc',
    pageSize: '10',
    fields: 'files(id,name,modifiedTime)',
  })
  const response = await driveFetch(`${DRIVE_FILES_URL}?${params}`)
  return (await response.json() as DriveFileList).files ?? []
}

const createFolder = async () => {
  const response = await driveFetch(`${DRIVE_FILES_URL}?fields=id,name,modifiedTime`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: GOOGLE_DRIVE_FOLDER_NAME, mimeType: FOLDER_MIME_TYPE }),
  })
  return response.json() as Promise<DriveFile>
}

const getOrCreateFolder = async () => {
  return await findFolder() ?? createFolder()
}

const findFolder = async () => {
  const folderName = escapeQueryValue(GOOGLE_DRIVE_FOLDER_NAME)
  const folders = await listFiles(`name='${folderName}' and mimeType='${FOLDER_MIME_TYPE}' and trashed=false`)
  return folders[0]
}

const findBackupFile = async (folderId: string) => {
  const fileName = escapeQueryValue(GOOGLE_DRIVE_BACKUP_FILE_NAME)
  const files = await listFiles(`name='${fileName}' and '${escapeQueryValue(folderId)}' in parents and trashed=false`)
  return files[0]
}

const createBackupFile = async (folderId: string) => {
  const response = await driveFetch(`${DRIVE_FILES_URL}?fields=id,name,modifiedTime`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: GOOGLE_DRIVE_BACKUP_FILE_NAME,
      mimeType: 'application/json',
      parents: [folderId],
    }),
  })
  return response.json() as Promise<DriveFile>
}

export const backupToGoogleDrive = async (backup: BackupData) => {
  const folder = await getOrCreateFolder()
  const currentFile = await findBackupFile(folder.id) ?? await createBackupFile(folder.id)
  const params = new URLSearchParams({ uploadType: 'media', fields: 'id,name,modifiedTime' })
  const response = await driveFetch(`${DRIVE_UPLOAD_URL}/${encodeURIComponent(currentFile.id)}?${params}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(backup, null, 2),
  })
  return response.json() as Promise<DriveFile>
}

export const restoreFromGoogleDrive = async () => {
  const folder = await findFolder()
  if (!folder) throw new GoogleDriveError('BACKUP_NOT_FOUND')
  const backupFile = await findBackupFile(folder.id)
  if (!backupFile) throw new GoogleDriveError('BACKUP_NOT_FOUND')

  const response = await driveFetch(`${DRIVE_FILES_URL}/${encodeURIComponent(backupFile.id)}?alt=media`)
  const text = await response.text()
  try {
    return {
      backup: parseBackupJson(text),
      modifiedTime: backupFile.modifiedTime,
    }
  } catch {
    throw new GoogleDriveError('INVALID_BACKUP')
  }
}
