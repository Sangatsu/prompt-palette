export const SettingsScreen = () => (
  <main className="screen simple-screen">
    <p className="section-kicker">APP &amp; DATA</p>
    <h2>設定</h2>
    <p className="lead">データのバックアップとアプリの設定をまとめます。</p>
    <section className="settings-list">
      <div><span>ローカル保存</span><strong>IndexedDB</strong></div>
      <div><span>JSONバックアップ</span><strong>実装予定</strong></div>
      <div><span>Google Drive</span><strong>第2段階</strong></div>
    </section>
  </main>
)
