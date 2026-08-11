import type { BackupData, ImportMode } from '../../types/backup'
import { BackupPanel } from './BackupPanel'
import { GoogleDrivePanel } from './GoogleDrivePanel'
import { PwaInstallPanel } from './PwaInstallPanel'
import type { GoogleDriveBackupController } from '../../hooks/useGoogleDriveAutoBackup'

type Props = {
  entryCount: number
  presetCount: number
  categoryCount: number
  onCreateBackup: () => Promise<BackupData>
  onRestoreBackup: (backup: BackupData, mode: ImportMode) => Promise<void>
  driveBackup: GoogleDriveBackupController
}

export const SettingsScreen = ({ entryCount, presetCount, categoryCount, onCreateBackup, onRestoreBackup, driveBackup }: Props) => (
  <main className="screen settings-screen">
    <p className="section-kicker">APP &amp; DATA</p>
    <h2>設定</h2>
    <p className="lead">大切な辞書・セットのバックアップとアプリの設定をまとめます。</p>
    <section className="settings-list">
      <div><span>ローカル保存</span><strong>IndexedDB</strong></div>
      <div><span>オフライン利用</span><strong>有効</strong></div>
      <div><span>Google Drive</span><strong>{driveBackup.enabled ? '変更時に自動保存' : '手動保存'}</strong></div>
    </section>
    <PwaInstallPanel />
    <GoogleDrivePanel
      entryCount={entryCount}
      presetCount={presetCount}
      onRestoreBackup={onRestoreBackup}
      driveBackup={driveBackup}
    />
    <BackupPanel
      entryCount={entryCount}
      presetCount={presetCount}
      categoryCount={categoryCount}
      onCreateBackup={onCreateBackup}
      onRestoreBackup={onRestoreBackup}
    />
  </main>
)
