import { usePwaStatus } from '../../hooks/usePwaStatus'
import { applyServiceWorkerUpdate, dismissServiceWorkerNotice } from '../../pwa/serviceWorker'

export const PwaStatusBanner = () => {
  const { isOnline, serviceWorkerState } = usePwaStatus()

  if (!isOnline) {
    return <aside className="pwa-banner offline" role="status">オフラインです。保存済みの辞書はそのまま使えます。</aside>
  }

  if (serviceWorkerState === 'update-available') {
    return (
      <aside className="pwa-banner update" role="status">
        <span>新しいバージョンがあります。</span>
        <button type="button" onClick={() => void applyServiceWorkerUpdate()}>更新する</button>
      </aside>
    )
  }

  if (serviceWorkerState === 'offline-ready') {
    return (
      <aside className="pwa-banner ready" role="status">
        <span>オフラインでも使えるようになりました。</span>
        <button type="button" onClick={dismissServiceWorkerNotice} aria-label="通知を閉じる">×</button>
      </aside>
    )
  }

  return null
}
