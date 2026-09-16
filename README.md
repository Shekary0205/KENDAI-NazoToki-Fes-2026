# 藤龍祭 謎解き巡り

高崎健康福祉大学の大学祭「藤龍祭」で、ブースを巡りながら謎を解くスタンプラリー型の Web アプリです。
謎解きの内容（コース・謎・次の目的地・戦闘パート・敵）は、アプリ内の作成画面から GUI で作成・公開できます。

## 起動

```bash
npm i
npm run dev
```

- 参加者画面: `http://localhost:5173/`
- 作成画面: `http://localhost:5173/editor`（パスワードは `src/app/editor/editor-config.ts` の `EDITOR_PASSWORD`）

型チェック: `npm run typecheck` ／ 本番ビルド: `npm run build`

## 作成画面の使い方

1. `/editor` を開き、パスワードを入力する
2. **基本設定** … イベント名・紹介文・注意事項・景品案内などを入力
3. **コース** … コース（旧: 学部）を追加し、謎解きと戦闘パートを設定
   - 謎解き: 現在地（ブース）、謎の本文、ヒント、回答形式（文字入力／選択式／複数選択／複数入力欄）、解説、次の目的地
   - 戦闘パート: 発生タイミング（どの謎の後か）、敵の名前・アイコン（絵文字 or 画像）、HP・ダメージ、クイズ一覧
   - 最後の謎の後に置いた戦闘はボス戦になり、勝利でコースクリア
4. **公開・保存** … チェック結果を確認し、テストプレイで動作確認してから公開

編集内容は端末（ブラウザの localStorage）に自動保存されます。

- **テストプレイ**: ヘッダーまたは「公開・保存」タブの「テストプレイ」で、下書きの内容を参加者画面で確認できます（画面上部に「テストプレイ中」バナーが出ます。テストプレイ中のクリア記録はサーバーに送られません）
- **画像**: 敵の画像や謎の画像はアップロード時に長辺 640px 以内へ自動縮小され、データに埋め込まれます。下書きの目安サイズは 2MB 以下です
- **参加者登録**: 参加者はニックネームだけで登録でき、自動発行される「引き継ぎコード」で別の端末に進行状況を引き継げます

## 参加者への公開方法

参加者のスマホは起動時に次の順でデータを読み込みます。

1. サーバー（Supabase `festival_projects` テーブル）に公開されたデータ
2. 通信できないときは前回取得したキャッシュ
3. `public/festival.json`（同梱ファイル）
4. 内蔵サンプル

### A. サーバーに公開する（推奨・即時反映）

初回のみ Supabase 側のセットアップが必要です。

1. `supabase/migrations/20260916_festival_projects.sql` を開き、`v_password := 'CHANGE-ME'` を実行委員会だけが知る編集パスワード（8文字以上）に書き換える
2. Supabase ダッシュボード → SQL Editor でファイル全体を実行する
3. 作成画面の「公開・保存」タブで編集パスワードを入力して「公開する」

公開データは誰でも読めますが、書き換えはパスワード検証を通る RPC（`publish_festival`）経由でしか行えません。パスワードは同タブの「編集パスワードの変更」から変更できます。

同じ SQL には引き継ぎ確認用の `verify_participant` 関数も含まれています。この関数があると、アプリは引き継ぎの照合にこれを使うため、`accounts` テーブルの anon 読み取りを止めても引き継ぎが動きます（SQL 末尾のコメント参照。旧 KENDAI 版アプリを併用しない場合のみ実行してください）。

### B. JSON を同梱してデプロイする（サーバー無し）

作成画面の「JSON を書き出す」で保存したファイルを `public/festival.json` として配置し、デプロイします。
サーバーに公開データがある場合はそちらが優先されます。

## 構成

- `src/app/data/festival-types.ts` … データ型
- `src/app/data/festival-store.ts` … 読み込み・下書き・プレビュー・検証
- `src/app/data/default-festival.ts` … 内蔵サンプル
- `src/app/editor/` … 作成画面
- `src/app/components/` … 参加者画面（Opening / Home / CourseSelect / CourseStage / CourseBattle / CourseComplete / AllComplete）
- `src/app/components/jp/` … 和風装飾（藤・竹・龍のモチーフ、背景）
- `supabase/migrations/` … サーバー側セットアップ SQL

元の Figma プロジェクト: https://www.figma.com/design/5yJD8QBfRNRMMNrAOHJirM/KENDAI%E8%AC%8E%E8%A7%A3%E3%81%8D%E3%83%95%E3%82%A7%E3%82%B92026
