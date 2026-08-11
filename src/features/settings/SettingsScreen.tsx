import type { BackupData, ImportMode } from '../../types/backup'
import { BackupPanel } from './BackupPanel'
import { GoogleDrivePanel } from './GoogleDrivePanel'
import { PwaInstallPanel } from './PwaInstallPanel'
import type { GoogleDriveBackupController } from '../../hooks/useGoogleDriveAutoBackup'
import type { ThemeMode, useAppearance } from '../../hooks/useAppearance'
import type { CSSProperties } from 'react'

type AppearanceController = ReturnType<typeof useAppearance>

const themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'light', label: 'ライト', icon: '☀' },
  { value: 'dark', label: 'ダーク', icon: '☾' },
  { value: 'system', label: 'システム', icon: '◐' },
]

const accentOptions = ['#e96f4a', '#8b6fc7', '#3c82c4', '#278b78', '#c45d8b', '#d28a2e']

type Props = {
  entryCount: number
  presetCount: number
  categoryCount: number
  onCreateBackup: () => Promise<BackupData>
  onRestoreBackup: (backup: BackupData, mode: ImportMode) => Promise<void>
  driveBackup: GoogleDriveBackupController
  appearance: AppearanceController
}

export const SettingsScreen = ({ entryCount, presetCount, categoryCount, onCreateBackup, onRestoreBackup, driveBackup, appearance }: Props) => (
  <main className="screen settings-screen">
    <p className="section-kicker">APP &amp; DATA</p>
    <h2>設定</h2>
    <p className="lead">大切な辞書・セットのバックアップとアプリの設定をまとめます。</p>
    <section className="settings-list">
      <div><span>ローカル保存</span><strong>IndexedDB</strong></div>
      <div><span>オフライン利用</span><strong>有効</strong></div>
      <div><span>Google Drive</span><strong>{driveBackup.enabled ? '変更時に自動保存' : '手動保存'}</strong></div>
    </section>
    <section className="appearance-card" aria-labelledby="appearance-heading">
      <header>
        <div>
          <p className="section-kicker">APPEARANCE</p>
          <h3 id="appearance-heading">見た目</h3>
        </div>
        <span>{appearance.resolvedTheme === 'dark' ? 'ダーク表示中' : 'ライト表示中'}</span>
      </header>
      <fieldset>
        <legend>テーマ</legend>
        <div className="theme-options">
          {themeOptions.map((option) => (
            <label key={option.value} className={appearance.themeMode === option.value ? 'selected' : ''}>
              <input
                type="radio"
                name="theme"
                value={option.value}
                checked={appearance.themeMode === option.value}
                onChange={() => appearance.setThemeMode(option.value)}
              />
              <span aria-hidden="true">{option.icon}</span>
              <strong>{option.label}</strong>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>アクセントカラー</legend>
        <div className="accent-options">
          {accentOptions.map((color) => (
            <button
              key={color}
              type="button"
              className={appearance.accentColor.toLowerCase() === color ? 'selected' : ''}
              style={{ '--swatch-color': color } as CSSProperties}
              aria-label={`アクセントカラー ${color}`}
              aria-pressed={appearance.accentColor.toLowerCase() === color}
              onClick={() => appearance.setAccentColor(color)}
            />
          ))}
          <label className="custom-accent" title="好きな色を選ぶ">
            <input
              type="color"
              value={appearance.accentColor}
              onChange={(event) => appearance.setAccentColor(event.target.value)}
              aria-label="カスタムアクセントカラー"
            />
            <span>＋</span>
          </label>
        </div>
      </fieldset>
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
