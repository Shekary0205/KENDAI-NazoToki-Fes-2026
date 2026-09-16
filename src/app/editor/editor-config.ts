/**
 * 作成画面の設定
 *
 * EDITOR_PASSWORD は参加者が誤って作成画面に入らないための簡易ロック。
 * （公開データの書き換えはサーバー側の編集パスワードで別途保護される）
 */
export const EDITOR_PASSWORD = "toryusai2026";

/** 画像アップロード時の最大辺（px）。この長さに収まるよう縮小して data URL に変換する */
export const IMAGE_MAX_EDGE = 640;

/** 下書きサイズの警告しきい値（バイト）。localStorage は 5MB 程度が上限のため余裕を持たせる */
export const DRAFT_SIZE_WARN = 2 * 1024 * 1024;

/** 敵アイコンとして提案する絵文字 */
export const ENEMY_EMOJI_SUGGESTIONS = [
  "🐉", "🐲", "👹", "👺", "🦊", "🦝", "🐗", "🐍", "🦅", "🐺", "🦂", "🕷️",
  "👻", "💀", "🧙", "🥷", "🧟", "🤖", "👾", "🎃", "🌪️", "🔥", "⚡", "🌊",
];

/** コースアイコンとして提案する絵文字 */
export const COURSE_EMOJI_SUGGESTIONS = [
  "🏮", "🌸", "🎋", "🐉", "⛩️", "🎐", "🍡", "🎑", "🏯", "🌙", "🍁", "🎇",
  "🔮", "🗝️", "📜", "🧭", "🎎", "🍵", "🌿", "🪷",
];

/** 同梱画像（public/images）から選べる候補 */
export const BUNDLED_IMAGES: Array<{ path: string; label: string }> = [
  { path: "/images/1goukan-king.png", label: "王" },
  { path: "/images/iryo-jimu-princess.png", label: "姫" },
  { path: "/images/tatakau-eiyoushi.png", label: "戦う栄養士" },
  { path: "/images/noukin-sw.png", label: "戦士" },
  { path: "/images/suketto.png", label: "助っ人" },
  { path: "/images/kame.png", label: "亀" },
  { path: "/images/jaga.png", label: "じゃがいも" },
  { path: "/images/sakumotu.png", label: "作物" },
  { path: "/images/last.png", label: "巨神" },
  { path: "/images/world.png", label: "世界" },
  { path: "/images/kami.jpeg", label: "神" },
  { path: "/images/bell.png", label: "鐘" },
  { path: "/images/dna.png", label: "DNA" },
  { path: "/images/douro.png", label: "道路" },
];
