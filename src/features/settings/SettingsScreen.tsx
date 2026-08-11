import type { BackupData, ImportMode } from '../../types/backup'
import { BackupPanel } from './BackupPanel'
import { GoogleDrivePanel } from './GoogleDrivePanel'
import { PwaInstallPanel } from './PwaInstallPanel'

type Props = {
  entryCount: number
  presetCount: number
  categoryCount: number
  onCreateBackup: () => Promise<BackupData>
  onRestoreBackup: (backup: BackupData, mode: ImportMode) => Promise<void>
}

export const SettingsScreen = ({ entryCount, presetCount, categoryCount, onCreateBackup, onRestoreBackup }: Props) => (
  <main className="screen settings-screen">
    <p className="section-kicker">APP &amp; DATA</p>
    <h2>設定</h2>
    <p className="lead">大切な辞書・セットのバックアップとアプリの設定をまとめます。</p>
    <section className="settings-list">
      <div><span>ローカル保存</span><strong>IndexedDB</strong></div>
      <div><span>オフライン利用</span><strong>有効</strong></div>
      <div><span>Google Drive</span><strong>手動同期</strong></div>
    </section>
    <PwaInstallPanel />
    <GoogleDrivePanel
      entryCount={entryCount}
      presetCount={presetCount}
      onCreateBackup={onCreateBackup}
      onRestoreBackup={onRestoreBackup}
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
