const isStandalone = () => (
  window.matchMedia('(display-mode: standalone)').matches
  || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
)

export const PwaInstallPanel = () => {
  const installed = isStandalone()

  return (
    <section className={`pwa-install-card${installed ? ' installed' : ''}`}>
      <div className="pwa-install-icon" aria-hidden="true">{installed ? '✓' : '＋'}</div>
      <div>
        <p className="section-kicker">HOME SCREEN</p>
        <h3>{installed ? 'ホーム画面から起動中' : 'iPhoneに追加できます'}</h3>
        <p>
          {installed
            ? 'アプリ表示で利用しています。辞書検索とプロンプト作成はオフラインでも動作します。'
            : 'Safariの共有ボタンから「ホーム画面に追加」を選ぶと、アプリのように起動できます。'}
        </p>
      </div>
    </section>
  )
}
