type Props = { entryCount: number; categoryCount: number }

export const DictionaryScreen = ({ entryCount, categoryCount }: Props) => (
  <main className="screen simple-screen">
    <p className="section-kicker">YOUR COLLECTION</p>
    <h2>辞書管理</h2>
    <p className="lead">日本語と画像生成向け英語表現の組み合わせを育てる場所です。</p>
    <div className="stat-grid">
      <article><strong>{entryCount}</strong><span>登録表現</span></article>
      <article><strong>{categoryCount}</strong><span>カテゴリ</span></article>
    </div>
    <div className="notice-card">
      <span>02</span>
      <div><strong>次の工程</strong><p>登録・編集・削除とカテゴリ管理を実装します。</p></div>
    </div>
  </main>
)
