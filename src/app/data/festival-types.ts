/**
 * 藤龍祭 謎解きフェス — データ型定義
 *
 * 作成画面（/editor）で編集し、JSON として保存・公開されるデータの型。
 * プレイヤー側の全画面はこの型だけを参照する。
 */

/** 謎解きの回答形式 */
export type StageAnswerType = "text" | "select" | "checkbox" | "multi-input";

/** 1つの謎解き（ブース／目的地） */
export interface StageData {
  /** コース内で一意な連番（1始まり）。プレイヤーの進行はこの番号で管理する */
  id: number;
  /** 現在地（ブース名・場所） */
  location: string;
  /** 謎の本文 */
  riddle: string;
  /** ヒント（空なら「ヒントを見る」ボタンを出さない） */
  hint: string;
  /** ヒントに付与するリンクURL */
  hintUrl?: string;
  /** 謎文の下に表示する画像（URL または data URL） */
  riddleImage?: string;
  /** 回答形式（未指定は text） */
  type?: StageAnswerType;
  /** text 形式の正解 */
  answer: string;
  /** text 形式の別解（正規化後に一致すれば正解） */
  alternateAnswers?: string[];
  /** select / checkbox 形式の選択肢 */
  options?: string[];
  /** select 形式の正解インデックス */
  correctIndex?: number;
  /** checkbox 形式の正解インデックス（複数） */
  correctIndices?: number[];
  /** multi-input 形式: 各入力欄の受け入れ可能な答えリスト */
  multiAnswers?: string[][];
  /** multi-input 形式: 各入力欄のラベル */
  inputLabels?: string[];
  /** 正解後に表示する解説 */
  explanation?: string;
  /** 次の目的地の案内文 */
  nextLocationHint: string;
  /** 次の目的地の補足（タイトルと本文） */
  nextLocationDetail?: {
    title: string;
    body: string;
  };
  /** true なら「次の目的地」画面をスキップして直接進む */
  skipNextLocationScreen?: boolean;
  /** この謎解き中に流すBGM（未指定は field） */
  bgm?: BgmTrackId;
}

/** 戦闘パートのクイズ */
export interface BattleQuestion {
  question: string;
  options: string[];
  /** single: 1つ選択（既定） / checkbox: 複数選択 */
  type?: "single" | "checkbox";
  /** single の正解インデックス */
  correctIndex?: number;
  /** checkbox の正解インデックス（複数） */
  correctIndices?: number[];
  /** 回答後に表示する解説 */
  explanation?: string;
  /** 解説に表示する画像 */
  explanationImage?: string;
}

/** 戦闘パート（中間戦・ボス戦） */
export interface BattleData {
  /** コース内で一意なID */
  id: number;
  /** このステージIDをクリアした後に発生する */
  afterStageId: number;
  /** 敵の名前 */
  enemyName: string;
  /** 敵のアイコン（絵文字）。画像が無い場合に使用 */
  enemyIcon?: string;
  /** 敵の画像（URL または data URL） */
  enemyImage?: string;
  /** 画像の拡大率（既定 1） */
  enemyImageScale?: number;
  /** 画像を左右反転する */
  enemyImageFlip?: boolean;
  /** 画像のY方向シフト（例: "10%"） */
  enemyImageOffsetY?: string;
  /** 登場時のセリフ・紹介文 */
  introMessage?: string;
  enemyMaxHp: number;
  playerMaxHp: number;
  damageToEnemy: number;
  damageToPlayer: number;
  /** クイズ一覧 */
  questions: BattleQuestion[];
  /** true なら出題順をランダムにする */
  randomOrder?: boolean;
  /** 勝利画面で表示する「次の目的地」 */
  nextLocationHint?: string;
  /** 勝利時のメッセージ */
  victoryMessage?: string;
  /** 戦闘中に流すBGM（未指定は battle） */
  battleBgm?: BgmTrackId;
}

/** コースのテーマカラー（和の色名） */
export const COURSE_COLORS = ["fuji", "take", "ryu", "shu", "kin", "sakura", "sumi"] as const;
export type CourseColor = (typeof COURSE_COLORS)[number];

/** BGMトラックID */
export const BGM_TRACK_IDS = [
  "gym",
  "field",
  "cave",
  "mansion",
  "lastRoad",
  "trainer",
  "battle",
  "wildBattle",
  "trainerBattle",
  "finalBattle",
  "victory",
] as const;
export type BgmTrackId = (typeof BGM_TRACK_IDS)[number];

/** 1つのコース（旧: 学部）。ブースを巡る一連の謎解き */
export interface CourseData {
  /** 一意なID（自動生成・変更不可） */
  id: string;
  /** コース名（例: 藤の道） */
  name: string;
  /** エリア・場所の説明（例: 1号館〜3号館） */
  area: string;
  /** コースの紹介文 */
  description?: string;
  /** テーマカラー */
  color: CourseColor;
  /** アイコン（絵文字） */
  icon: string;
  /** 参加に必要なパスワード（空なら誰でも参加可） */
  unlockPassword?: string;
  /** 謎解き（順番通りに進む） */
  stages: StageData[];
  /** 戦闘パート（afterStageId で発生タイミングを指定） */
  battles: BattleData[];
  /** コースクリア時のメッセージ */
  completionMessage?: string;
}

/** 謎解きフェス全体の設定 */
export interface FestivalConfig {
  /** データ形式バージョン */
  version: 1;
  /** 公開時の識別子（サーバー上のキー） */
  id: string;
  /** イベント名（例: 藤龍祭 謎解き巡り） */
  title: string;
  /** サブタイトル（例: 高崎健康福祉大学 藤龍祭2026） */
  subtitle: string;
  /** ホーム画面の紹介文 */
  description: string;
  /** 注意事項（箇条書き） */
  rules: string[];
  /** 景品・ゴールの案内 */
  prizeInfo: string;
  /** 全コースクリア時の案内（景品受け取り場所など） */
  allClearMessage: string;
  /** 主催（フッター表記） */
  organizer: string;
  /** コース一覧 */
  courses: CourseData[];
  /** 最終更新日時（ISO） */
  updatedAt?: string;
}

/** 作成画面のバリデーション結果 */
export interface ValidationIssue {
  level: "error" | "warning";
  message: string;
  courseId?: string;
  stageId?: number;
  battleId?: number;
}
