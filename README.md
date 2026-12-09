# KENDAI 謎解きフェス 2026

高崎健康福祉大学のキャンパスを歩きながら謎を解く、スマホ向けの周遊型謎解きゲーム。
参加者はプレイする学科を選択し校舎に貼られた謎を解きながら学内を探索する。
探索中にはクイズバトルや学科の特色を反映したミニゲームを挟み、楽しみながら本学について知ることができる新入生向け企画。

- 公開サイト: https://kendai-nazotoki-fes-2026.vercel.app

<!-- スクリーンショットを docs/screenshots/ に置いて、ここに 2〜3 枚並べる -->

<img src="docs/screenshots/gakubu-yakugakubu.png" alt="学部巡り版 薬学部の謎の画面" width="300">

## 2 つの版

| 版 | 時期 | 内容 |
| --- | --- | --- |
| [v1 学部巡り版](https://github.com/Shekary0205/KENDAI-NazoToki-Fes-2026/releases/tag/v1-gakubu-meguri) | 2026年4〜5月 | 学部・学科を巡る「KENDAI 謎解きフェス」。学部ごとのコース、各学科の特色を反映したゲームを実装 |
| [v2 藤龍祭版](https://github.com/Shekary0205/KENDAI-NazoToki-Fes-2026/releases/tag/v2-toryusai) | 2026年10月 | 大学祭での企画としてリリース。謎を解きながら様々な出展、企画をツアー形式で楽しめる。実行委員会のメンバーが自ら問題を作成し同線を作れるよう、エディタ画面を実装した。 |

新入生向けの謎解きが好評だったため、大学祭の出展でもリリースした。
謎解きの作成や運営に携わってみたいという学生が多かったため、問題をコードに書き込むのではなく実行委員会メンバーが作成画面で謎やクイズバトルを編集し公開できるようにした。
私が学生団体を離れたあとも本サービスを利用すればWEBを利用した謎解きイベントが作成できる。

## 技術構成

- React 18 / TypeScript / Vite / Tailwind CSS v4 / React Router
- Supabase（PostgreSQL、Row Level Security、RPC）
- Vercel でホスティング
- デザインは Figma で作り、Figma Make の書き出しを土台に開発しました。その後の実装は AI コーディングエージェント（Claude Code）と一緒に進めています

```
src/app/components/   プレイヤー画面
src/app/editor/       作成画面
src/app/data/         データの型、標準データ、公開データの読み込み
supabase/migrations/  公開用テーブルと関数
```

## 手元で動かす

```bash
npm ci
npm run dev
```


## 権利表記

- UI コンポーネントの一部に [shadcn/ui](https://ui.shadcn.com/)（MIT License）を使用。

## 作者

シェカリ裕真（高崎健康福祉大学 健康福祉学部 医療情報学科）
