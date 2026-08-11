import { useRef, useState, type ChangeEvent } from 'react'
import { Modal } from '../../components/ui/Modal'
import { parseBackupJson } from '../../services/backupService'
import type { BackupData, ImportMode } from '../../types/backup'

type Props = {
  entryCount: number
  presetCount: number
  categoryCount: number
  onCreateBackup: () => Promise<BackupData>
  onRestoreBackup: (backup: BackupData, mode: ImportMode) => Promise<void>
}

const errorMessage = (error: unknown) => {
  if (!(error instanceof Error)) return 'JSONファイルを読み込めませんでした。'
  if (error.message === 'INVALID_JSON') return 'JSONとして読み込めないファイルです。'
  if (error.message === 'UNSUPPORTED_BACKUP') return '対応していないバックアップ形式です。'
  if (error.message === 'INVALID_ENTRIES') return '辞書データの形式が正しくありません。'
  if (error.message === 'INVALID_PRESETS') return 'セットデータの形式が正しくありません。'
  if (error.message === 'INVALID_CATEGORIES' || error.message === 'MISSING_CATEGORY') return 'カテゴリデータの形式が正しくありません。'
  if (error.message === 'DUPLICATE_IDS') return '同じIDのデータが重複しています。'
  return 'JSONファイルを読み込めませんでした。'
}

export const BackupPanel = ({ entryCount, presetCount, categoryCount, onCreateBackup, onRestoreBackup }: Props) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingBackup, setPendingBackup] = useState<BackupData>()
  const [selectedFileName, setSelectedFileName] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isWorking, setIsWorking] = useState(false)
  const [isReplaceConfirmationOpen, setIsReplaceConfirmationOpen] = useState(false)

  const handleExport = async () => {
    setIsWorking(true)
    setMessage('')
    setError('')
    try {
      const backup = await onCreateBackup()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `prompt-palette-${backup.exportedAt.slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage(`辞書${backup.entries.length}件・セット${backup.presets.length}件をエクスポートしました`)
    } catch {
      setError('JSONをエクスポートできませんでした。')
    } finally {
      setIsWorking(false)
    }
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setMessage('')
    setError('')
    if (file.size > 10 * 1024 * 1024) {
      setError('10MB以下のJSONファイルを選択してください。')
      return
    }

    try {
      const backup = parseBackupJson(await file.text())
      setSelectedFileName(file.name)
      setPendingBackup(backup)
      setIsReplaceConfirmationOpen(false)
    } catch (readError) {
      setError(errorMessage(readError))
    }
  }

  const handleImport = async (mode: ImportMode) => {
    if (!pendingBackup) return
    setIsWorking(true)
    setError('')
    try {
      const importedCount = pendingBackup.entries.length
      const importedPresetCount = pendingBackup.presets.length
      await onRestoreBackup(pendingBackup, mode)
      setPendingBackup(undefined)
      setIsReplaceConfirmationOpen(false)
      setMessage(mode === 'replace'
        ? `辞書${importedCount}件・セット${importedPresetCount}件で置き換えました`
        : `辞書${importedCount}件・セット${importedPresetCount}件をマージしました`)
    } catch {
      setError('インポートに失敗しました。現在の辞書は変更されていません。')
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <>
      <section className="backup-card">
        <header>
          <div><p className="section-kicker">LOCAL BACKUP</p><h3>JSONバックアップ</h3></div>
          <span className="backup-status">{entryCount} entries</span>
        </header>
        <p>辞書・セット・カテゴリを1つのJSONファイルに保存します。Google Drive連携後も、この手動バックアップは利用できます。</p>
        <div className="backup-actions">
          <button className="primary-button" type="button" onClick={() => void handleExport()} disabled={isWorking}>JSONを書き出す</button>
          <button className="secondary-button" type="button" onClick={() => fileInputRef.current?.click()} disabled={isWorking}>JSONを読み込む</button>
          <input ref={fileInputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={(event) => void handleFileChange(event)} />
        </div>
        <div className="backup-data-summary"><span>辞書 <strong>{entryCount}</strong>件</span><span>セット <strong>{presetCount}</strong>件</span><span>カテゴリ <strong>{categoryCount}</strong>件</span></div>
        {message && <p className="backup-feedback success" role="status">✓ {message}</p>}
        {error && <p className="backup-feedback error" role="alert">{error}</p>}
      </section>

      {pendingBackup && (
        <Modal title="JSONをインポート" eyebrow="RESTORE BACKUP" onClose={() => setPendingBackup(undefined)}>
          <div className="import-panel">
            <section className="import-file-summary">
              <span aria-hidden="true">JSON</span>
              <div><strong>{selectedFileName}</strong><small>{new Date(pendingBackup.exportedAt).toLocaleString('ja-JP')} に作成</small></div>
            </section>
            <div className="import-counts"><span><strong>{pendingBackup.entries.length}</strong>辞書項目</span><span><strong>{pendingBackup.presets.length}</strong>セット</span><span><strong>{pendingBackup.categories.length}</strong>カテゴリ</span></div>
            <div className="import-mode-list">
              <button type="button" onClick={() => void handleImport('merge')} disabled={isWorking}>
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
              <div className="replace-confirmation" role="alertdialog" aria-label="辞書の完全置換を確認">
                <p><strong>本当に置き換えますか？</strong><span>現在の辞書{entryCount}件とセット{presetCount}件は削除されます。先にエクスポートしておくと安全です。</span></p>
                <div><button type="button" onClick={() => setIsReplaceConfirmationOpen(false)}>やめる</button><button type="button" className="danger-confirm-button" onClick={() => void handleImport('replace')} disabled={isWorking}>{isWorking ? '復元中…' : '完全置換する'}</button></div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
