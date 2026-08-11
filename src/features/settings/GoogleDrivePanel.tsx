import { useEffect, useState } from 'react'
import { Modal } from '../../components/ui/Modal'
import { GoogleDriveError, initializeGoogleDrive, restoreFromGoogleDrive } from '../../services/googleDriveService'
import type { GoogleDriveBackupController, GoogleDriveBackupStatus } from '../../hooks/useGoogleDriveAutoBackup'
import type { BackupData, ImportMode } from '../../types/backup'

type Props = {
  entryCount: number
  presetCount: number
  onRestoreBackup: (backup: BackupData, mode: ImportMode) => Promise<void>
  driveBackup: GoogleDriveBackupController
}

const autoStatusLabel: Record<GoogleDriveBackupStatus, string> = {
  off: '自動保存オフ',
  pending: '同期待ち',
  syncing: '同期中',
  synced: '同期済み',
  reconnect: '再接続が必要',
  offline: 'オフライン',
  error: '同期エラー',
}

const errorMessage = (error: unknown) => {
  if (!(error instanceof GoogleDriveError)) return 'Google Driveとの通信に失敗しました。'
  if (error.code === 'OFFLINE') return '現在オフラインのためGoogle Driveを利用できません。'
  if (error.code === 'GIS_UNAVAILABLE') return 'Googleの認証機能を読み込めませんでした。通信状態を確認してください。'
  if (error.code === 'AUTH_DENIED') return 'Googleアカウントの認証がキャンセルされました。'
  if (error.code === 'AUTH_EXPIRED') return 'Google Driveの接続期限が切れました。もう一度操作してください。'
  if (error.code === 'BACKUP_NOT_FOUND') return 'Google Driveにバックアップが見つかりません。'
  if (error.code === 'INVALID_BACKUP') return 'Google Drive上のバックアップ形式が正しくありません。'
  return 'Google Driveとの通信に失敗しました。ローカルデータは変更されていません。'
}

export const GoogleDrivePanel = ({ entryCount, presetCount, onRestoreBackup, driveBackup }: Props) => {
  const [isReady, setIsReady] = useState(false)
  const [isWorking, setIsWorking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pendingBackup, setPendingBackup] = useState<BackupData>()
  const [remoteModifiedTime, setRemoteModifiedTime] = useState('')
  const [isReplaceConfirmationOpen, setIsReplaceConfirmationOpen] = useState(false)

  useEffect(() => {
    void initializeGoogleDrive()
      .then(() => setIsReady(true))
      .catch((loadError) => setError(errorMessage(loadError)))
  }, [])

  const authorize = async () => {
    await driveBackup.connect()
  }

  const handleBackup = async () => {
    setIsWorking(true)
    setMessage('')
    setError('')
    try {
      await authorize()
      const result = await driveBackup.syncNow(true)
      if (result) setMessage(`辞書${result.backup.entries.length}件・セット${result.backup.presets.length}件をGoogle Driveにバックアップしました`)
    } catch (backupError) {
      setError(errorMessage(backupError))
    } finally {
      setIsWorking(false)
    }
  }

  const handleLoadBackup = async () => {
    setIsWorking(true)
    setMessage('')
    setError('')
    try {
      await authorize()
      const remote = await restoreFromGoogleDrive()
      setPendingBackup(remote.backup)
      setRemoteModifiedTime(remote.modifiedTime ?? remote.backup.exportedAt)
      setIsReplaceConfirmationOpen(false)
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setIsWorking(false)
    }
  }

  const handleRestore = async (mode: ImportMode) => {
    if (!pendingBackup) return
    setIsWorking(true)
    setError('')
    try {
      const restoredCount = pendingBackup.entries.length
      const restoredPresetCount = pendingBackup.presets.length
      await onRestoreBackup(pendingBackup, mode)
      setPendingBackup(undefined)
      setIsReplaceConfirmationOpen(false)
      setMessage(mode === 'replace'
        ? `Driveの辞書${restoredCount}件・セット${restoredPresetCount}件で置き換えました`
        : `Driveの辞書${restoredCount}件・セット${restoredPresetCount}件をマージしました`)
    } catch {
      setError('復元に失敗しました。現在の辞書は変更されていません。')
    } finally {
      setIsWorking(false)
    }
  }

  const handleDisconnect = async () => {
    await driveBackup.disconnect()
    setMessage('Google Driveとの接続を解除しました')
  }

  const handleAutoBackupChange = async (enabled: boolean) => {
    setMessage('')
    setError('')
    if (!enabled) {
      driveBackup.disable()
      setMessage('変更時の自動バックアップをオフにしました')
      return
    }

    setIsWorking(true)
    try {
      const result = await driveBackup.enable()
      if (result) setMessage('自動バックアップをオンにして、現在のデータを保存しました')
    } catch (enableError) {
      setError(errorMessage(enableError))
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <>
      <section className="drive-card">
        <header>
          <div><p className="section-kicker">GOOGLE DRIVE</p><h3>クラウドバックアップ</h3></div>
          <span className={`drive-status${driveBackup.status === 'synced' ? ' connected' : ''}`}>{autoStatusLabel[driveBackup.status]}</span>
        </header>
        <p>ローカルの辞書とセットを、Google Driveの「Prompt Palette」フォルダへ保存します。</p>
        <label className="drive-auto-setting">
          <span><strong>変更時に自動バックアップ</strong><small>編集後・ページ再表示・オンライン復帰時に、変更分をまとめて保存します。</small></span>
          <input
            type="checkbox"
            checked={driveBackup.enabled}
            onChange={(event) => void handleAutoBackupChange(event.target.checked)}
            disabled={!isReady || isWorking}
          />
        </label>
        {driveBackup.enabled && driveBackup.status === 'reconnect' && (
          <button className="drive-reconnect" type="button" onClick={() => void handleBackup()} disabled={!isReady || isWorking}>再接続して同期</button>
        )}
        <div className="drive-actions">
          <button className="primary-button" type="button" onClick={() => void handleBackup()} disabled={!isReady || isWorking}>
            {isWorking ? '処理中…' : 'Driveにバックアップ'}
          </button>
          <button className="secondary-button" type="button" onClick={() => void handleLoadBackup()} disabled={!isReady || isWorking}>Driveから復元</button>
        </div>
        <div className="drive-meta">
          <span>最終バックアップ</span>
          <strong>{driveBackup.lastBackupAt ? new Date(driveBackup.lastBackupAt).toLocaleString('ja-JP') : 'まだありません'}</strong>
        </div>
        {driveBackup.isAuthorized && <button className="drive-disconnect" type="button" onClick={() => void handleDisconnect()}>Google Driveの接続を解除</button>}
        {message && <p className="backup-feedback success" role="status">✓ {message}</p>}
        {error && <p className="backup-feedback error" role="alert">{error}</p>}
      </section>

      {pendingBackup && (
        <Modal title="Google Driveから復元" eyebrow="RESTORE FROM DRIVE" onClose={() => setPendingBackup(undefined)}>
          <div className="import-panel">
            <section className="import-file-summary">
              <span aria-hidden="true">DRIVE</span>
              <div><strong>prompt-dictionary.json</strong><small>{new Date(remoteModifiedTime).toLocaleString('ja-JP')} に更新</small></div>
            </section>
            <div className="import-counts"><span><strong>{pendingBackup.entries.length}</strong>辞書項目</span><span><strong>{pendingBackup.presets.length}</strong>セット</span><span><strong>{pendingBackup.categories.length}</strong>カテゴリ</span></div>
            <div className="import-mode-list">
              <button type="button" onClick={() => void handleRestore('merge')} disabled={isWorking}>
                <span className="mode-icon merge" aria-hidden="true">＋</span>
                <span><strong>現在の辞書へマージ</strong><small>同じIDは更新日時が新しい項目を残します</small></span>
                <span aria-hidden="true">›</span>
              </button>
              <button type="button" onClick={() => setIsReplaceConfirmationOpen(true)} disabled={isWorking}>
                <span className="mode-icon replace" aria-hidden="true">↻</span>
                <span><strong>現在の辞書を置き換える</strong><small>ローカルの辞書とカテゴリを完全置換します</small></span>
                <span aria-hidden="true">›</span>
              </button>
            </div>
            {isReplaceConfirmationOpen && (
              <div className="replace-confirmation" role="alertdialog" aria-label="Google Driveからの完全置換を確認">
                <p><strong>本当に置き換えますか？</strong><span>現在の辞書{entryCount}件とセット{presetCount}件は削除されます。先にJSONを書き出しておくと安全です。</span></p>
                <div><button type="button" onClick={() => setIsReplaceConfirmationOpen(false)}>やめる</button><button type="button" className="danger-confirm-button" onClick={() => void handleRestore('replace')} disabled={isWorking}>{isWorking ? '復元中…' : '完全置換する'}</button></div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
