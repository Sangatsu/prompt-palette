# Prompt Palette for PixAI

自分で登録した日本語・英語対応辞書から、画像生成AI向けの英語プロンプトを組み立てるローカルファーストPWAです。

## 開発

```bash
npm install
npm run dev
```

本番ビルドは `npm run build`、ビルド結果の確認は `npm run preview` で行います。PowerShellの実行ポリシーで `npm` が拒否される場合は `npm.cmd` を使ってください。

## データ保存方針

辞書とカテゴリは最初からIndexedDBに保存します。UI状態など消失しても問題がない設定だけを、将来的にlocalStorageへ保存します。データアクセスは `src/storage` に集約し、Google Drive同期や別の保存方式をUIから分離します。

## 実装ロードマップ

1. アプリ基盤・型・IndexedDB・画面骨格
2. 辞書とカテゴリの登録・編集・削除
3. 日本語検索と英語候補選択
4. プロンプト編集・並べ替え・コピー
5. 辞書一覧の検索・絞り込み、JSON入出力
6. PWA・オフライン・iPhone表示の最終調整
7. Google OAuthとGoogle Driveへの手動バックアップ・復元

## フォルダ構成

- `src/app`: アプリ全体の組み立て
- `src/components`: 複数機能で共有するUI
- `src/features`: 作成・辞書・設定ごとの機能と画面
- `src/storage`: IndexedDBとデータアクセス
- `src/types`: ドメイン型とバックアップ型
- `src/constants`: 初期カテゴリなどの固定値
- `src/hooks`: UIから使う状態管理フック
- `public`: PWAアイコンなどの静的ファイル
