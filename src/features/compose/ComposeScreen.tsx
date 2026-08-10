type Props = {
  entryCount: number
}

export const ComposeScreen = ({ entryCount }: Props) => (
  <main className="screen compose-screen">
    <section className="intro-block">
      <p className="section-kicker">BUILD YOUR PROMPT</p>
      <h2>思い描いた一枚を、<br />ことばから。</h2>
      <p>日本語で探して、ぴったりの英語表現を選びましょう。</p>
    </section>

    <section className="search-card" aria-labelledby="search-title">
      <label id="search-title" htmlFor="prompt-search">辞書を検索</label>
      <div className="search-input-wrap">
        <span aria-hidden="true">⌕</span>
        <input id="prompt-search" type="search" placeholder="例：見下ろす、笑顔、黒髪" disabled />
      </div>
      <p className="field-hint">検索機能は次の工程で有効になります</p>
    </section>

    <section className="empty-state">
      <div className="empty-illustration" aria-hidden="true"><span>＋</span></div>
      <h3>{entryCount === 0 ? '辞書はまだ空です' : `${entryCount}件の表現があります`}</h3>
      <p>まずは辞書画面から、よく使う表現を登録していきましょう。</p>
      <button type="button" disabled>最初の表現を登録</button>
    </section>

    <aside className="prompt-dock" aria-label="現在のプロンプト">
      <div>
        <span className="status-dot" />
        <strong>現在のプロンプト</strong>
        <small>0 words</small>
      </div>
      <p>選んだ英語表現がここに並びます</p>
    </aside>
  </main>
)
