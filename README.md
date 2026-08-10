# Prompt Palette

自分で登録した日本語・英語対応辞書から、PixAIを含む画像生成サービス向けの英語プロンプトを組み立てるローカルファーストPWAです。

本プロジェクトは個人開発の非公式ツールであり、PixAIの運営元との提携・承認関係はありません。

## 開発

```bash
npm install
npm run dev
```

本番ビルドは `npm run build`、ビルド結果の確認は `npm run preview` で行います。PowerShellの実行ポリシーで `npm` が拒否される場合は `npm.cmd` を使ってください。

## データ保存方針

辞書とカテゴリは最初からIndexedDBに保存します。UI状態など消失しても問題がない設定だけを、将来的にlocalStorageへ保存します。データアクセスは `src/storage` に集約し、Google Drive同期や別の保存方式をUIから分離します。

## 実装ロードマップ

1. ✅ アプリ基盤・型・IndexedDB・画面骨格
2. ✅ 辞書とカテゴリの登録・編集・削除
3. ✅ 日本語検索と英語候補選択
4. ✅ プロンプト編集・並べ替え・コピー
5. ✅ 辞書一覧の検索・絞り込み、JSON入出力
6. ✅ PWA・オフライン・iPhone表示の最終調整
7. ✅ Google OAuthとGoogle Driveへの手動バックアップ・復元

## 現在できること

- 日本語キーワード、別名、カテゴリ、メモの登録・編集・削除
- カンマ・読点・改行区切りの既存プロンプトから、重複を除いた辞書項目の一括登録
- 1つの日本語キーワードへの複数英語候補の登録
- 英語候補ごとの日本語の意味・使い分けメモの登録
- カテゴリの追加と名称変更
- 未使用カテゴリの安全な削除
- 日本語キーワードと別名の部分一致検索
- 英語候補のワンタップ追加と重複追加防止
- 選択した英語候補のカンマ区切りプレビュー
- 選択した英語表現の個別削除と全削除
- 上下ボタンによるプロンプト順序の変更
- プロンプト全文のクリップボードコピー
- 辞書一覧のキーワード検索とカテゴリ絞り込み
- 辞書・カテゴリのJSONエクスポート
- JSONインポート時の追加マージと完全置換
- バックアップ形式の検証と完全置換前の二段階確認
- iPhoneのホーム画面へ追加できるPWA設定
- 保存済み辞書を使ったオフライン検索・プロンプト作成
- アプリ更新とオフライン状態の通知
- iPhoneのセーフエリアと入力時ズームへの対応
- Google Driveへの手動バックアップと、マージ・完全置換を選べる復元
- Google Driveが使えない場合も影響を受けないローカルファースト動作

## Google Drive連携の設定

Google Drive連携は、マイドライブ内の `Prompt Palette/prompt-dictionary.json` を手動で作成・更新します。認証トークンはメモリ上だけに保持し、辞書の通常保存先は引き続きIndexedDBです。

Google Cloud Consoleでは次の設定を行います。

1. プロジェクトを作成し、**Google Drive API** を有効にする
2. Google Auth Platformの対象を **外部** にする。公開ステータスが **テスト** の場合だけ、自分のGoogleアカウントをテストユーザーへ追加する（**本番環境** の場合は不要）
3. データアクセスに `https://www.googleapis.com/auth/drive.file` だけを追加する
4. **ウェブ アプリケーション** のOAuthクライアントを作成し、承認済みJavaScript生成元へ次を追加する
   - `https://sangatsu.github.io`
   - `http://localhost:5173`
   - `http://127.0.0.1:5173`
   - `http://localhost:4173`
   - `http://127.0.0.1:4173`
5. リダイレクトURIは設定せず、発行されたクライアントIDを `src/config/googleDrive.ts` の `GOOGLE_CLIENT_ID` に設定する

ブラウザだけで動くアプリのため、クライアントシークレットは使用・保存しません。OAuth同意画面がテスト状態の場合、Googleの仕様により認証が一定期間で期限切れになるため、必要に応じて再接続してください。

## iPhoneで使う

`main` ブランチへマージすると、GitHub ActionsがGitHub Pages向けのPWAをビルドします。初回のみリポジトリの **Settings → Pages → Source** で **GitHub Actions** を選択してください。

公開後、iPhoneのSafariで `https://sangatsu.github.io/prompt-palette/` を開き、共有メニューから「ホーム画面に追加」を選びます。一度オンラインで開けば、保存済みの辞書検索とプロンプト作成をオフラインでも利用できます。

PWAアイコンを再生成するときは `npm run icons` を実行します。

## フォルダ構成

- `src/app`: アプリ全体の組み立て
- `src/components`: 複数機能で共有するUI
- `src/features`: 作成・辞書・設定ごとの機能と画面
- `src/storage`: IndexedDBとデータアクセス
- `src/types`: ドメイン型とバックアップ型
- `src/constants`: 初期カテゴリなどの固定値
- `src/hooks`: UIから使う状態管理フック
- `public`: PWAアイコンなどの静的ファイル
