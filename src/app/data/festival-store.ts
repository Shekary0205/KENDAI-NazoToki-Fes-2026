/**
 * 謎解きデータのストア
 *
 * - プレイ用: サーバー公開データ → ローカルキャッシュ → 同梱 festival.json → 内蔵サンプル の順に読み込む
 * - 作成用: 下書き（localStorage）とプレビューの管理
 */
import {
  BGM_TRACK_IDS,
  COURSE_COLORS,
  type BattleData,
  type BattleQuestion,
  type CourseColor,
  type CourseData,
  type FestivalConfig,
  type StageData,
  type ValidationIssue,
} from "./festival-types";
import { DEFAULT_FESTIVAL, DEFAULT_FESTIVAL_ID } from "./default-festival";
import { fetchPublishedFestival, fetchPublishedFestivalMeta } from "../utils/supabase";

const KEY_DRAFT = "festivalDraft";
const KEY_PUBLISHED_CACHE = "festivalPublishedCache";
const KEY_PREVIEW_FLAG = "festivalPreviewMode";

const hasWindow = () => typeof window !== "undefined";

export type FestivalSource = "preview" | "server" | "cache" | "bundled" | "builtin";

// ===== 現在プレイ中の謎解きデータ =====

let activeFestival: FestivalConfig = DEFAULT_FESTIVAL;
let activeSource: FestivalSource = "builtin";

export const getFestival = (): FestivalConfig => activeFestival;
export const getFestivalSource = (): FestivalSource => activeSource;
export const getCourses = (): CourseData[] => activeFestival.courses;
export const getCourseById = (id: string): CourseData | undefined =>
  activeFestival.courses.find((c) => c.id === id);
export const getCourseIds = (): string[] => activeFestival.courses.map((c) => c.id);

export const setActiveFestival = (festival: FestivalConfig, source: FestivalSource): void => {
  activeFestival = normalizeFestival(festival);
  activeSource = source;
};

/** プレイ用データを読み込む */
export async function loadFestivalForPlay(): Promise<{ festival: FestivalConfig; source: FestivalSource }> {
  // 1. プレビュー（作成画面のテストプレイ）
  if (isPreviewMode()) {
    const preview = loadPreviewFestival();
    if (preview) {
      setActiveFestival(preview, "preview");
      return { festival: activeFestival, source: "preview" };
    }
    stopPreview();
  }

  // 2. サーバー公開データ（更新日時が前回と同じなら本文はダウンロードせずキャッシュを使う）
  const cachedEntry = loadPublishedCache();
  const meta = await fetchPublishedFestivalMeta(DEFAULT_FESTIVAL_ID);
  if (meta.status === "ok" && cachedEntry && meta.updatedAt && cachedEntry.updatedAt === meta.updatedAt) {
    setActiveFestival(cachedEntry.festival, "server");
    return { festival: activeFestival, source: "server" };
  }
  // 更新日時の取得に失敗（通信断）したときは本文の取得も試みず、すぐキャッシュへ落とす
  const result = meta.status === "ok" ? await fetchPublishedFestival(DEFAULT_FESTIVAL_ID) : meta;
  if (result.status === "ok") {
    setActiveFestival(result.data, "server");
    savePublishedCache(activeFestival, result.updatedAt);
    return { festival: activeFestival, source: "server" };
  }

  // 3. ローカルキャッシュ（通信失敗時のみ。サーバーが「未公開」と明言した場合は使わない）
  if (result.status === "error" && cachedEntry) {
    setActiveFestival(cachedEntry.festival, "cache");
    return { festival: activeFestival, source: "cache" };
  }

  // 4. 同梱 festival.json
  const bundled = await fetchBundledFestival();
  if (bundled) {
    setActiveFestival(bundled, "bundled");
    return { festival: activeFestival, source: "bundled" };
  }

  // 5. 内蔵サンプル
  setActiveFestival(DEFAULT_FESTIVAL, "builtin");
  return { festival: activeFestival, source: "builtin" };
}

async function fetchBundledFestival(): Promise<FestivalConfig | null> {
  if (!hasWindow()) return null;
  try {
    const res = await fetch("/festival.json", { cache: "no-cache" });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    // SPA のリライトで index.html が返ってきた場合を除外
    if (!contentType.includes("json")) return null;
    const raw = await res.json();
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.courses)) return null;
    return normalizeFestival(raw as FestivalConfig);
  } catch {
    return null;
  }
}

interface PublishedCacheEntry {
  /** サーバー側の updated_at（更新確認用） */
  updatedAt: string | null;
  festival: FestivalConfig;
}

function savePublishedCache(festival: FestivalConfig, updatedAt: string | null): void {
  if (!hasWindow()) return;
  try {
    const entry: PublishedCacheEntry = { updatedAt, festival };
    localStorage.setItem(KEY_PUBLISHED_CACHE, JSON.stringify(entry));
  } catch {
    // 容量超過などは無視
  }
}

function loadPublishedCache(): PublishedCacheEntry | null {
  if (!hasWindow()) return null;
  try {
    const raw = localStorage.getItem(KEY_PUBLISHED_CACHE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "festival" in parsed) {
      return {
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
        festival: normalizeFestival(parsed.festival),
      };
    }
    // 旧形式（festival のみ）
    return { updatedAt: null, festival: normalizeFestival(parsed) };
  } catch {
    return null;
  }
}

// ===== 下書き（作成画面） =====

export const loadDraft = (): FestivalConfig | null => {
  if (!hasWindow()) return null;
  try {
    const raw = localStorage.getItem(KEY_DRAFT);
    return raw ? normalizeFestival(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

/** 下書きを保存する。容量超過などで保存できなければ false */
export const saveDraft = (festival: FestivalConfig): boolean => {
  if (!hasWindow()) return false;
  try {
    localStorage.setItem(KEY_DRAFT, JSON.stringify(festival));
    return true;
  } catch {
    return false;
  }
};

export const clearDraft = (): void => {
  if (!hasWindow()) return;
  localStorage.removeItem(KEY_DRAFT);
};

/** 下書きの概算サイズ（バイト） */
export const estimateFestivalSize = (festival: FestivalConfig): number => {
  try {
    return new Blob([JSON.stringify(festival)]).size;
  } catch {
    return JSON.stringify(festival).length;
  }
};

// ===== プレビュー（テストプレイ） =====
// プレビューは「この端末の下書き」をそのまま読む（別コピーを持たず localStorage 容量を節約する）

export const startPreview = (festival: FestivalConfig): boolean => {
  if (!hasWindow()) return false;
  if (!saveDraft(festival)) return false;
  try {
    sessionStorage.setItem(KEY_PREVIEW_FLAG, "1");
    return true;
  } catch {
    return false;
  }
};

export const isPreviewMode = (): boolean => {
  if (!hasWindow()) return false;
  try {
    return sessionStorage.getItem(KEY_PREVIEW_FLAG) === "1";
  } catch {
    return false;
  }
};

/** URL の ?preview=1 を検出してプレビューモードを有効化し、パラメータを取り除く */
export const consumePreviewParam = (): void => {
  if (!hasWindow()) return;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("preview") === "1") {
      sessionStorage.setItem(KEY_PREVIEW_FLAG, "1");
      params.delete("preview");
      const rest = params.toString();
      const url = window.location.pathname + (rest ? `?${rest}` : "") + window.location.hash;
      window.history.replaceState(window.history.state, "", url);
    }
  } catch {
    // ignore
  }
};

export const stopPreview = (): void => {
  if (!hasWindow()) return;
  try {
    sessionStorage.removeItem(KEY_PREVIEW_FLAG);
  } catch {
    // ignore
  }
};

const loadPreviewFestival = (): FestivalConfig | null => loadDraft();

// ===== 生成ヘルパー =====

export const newId = (prefix: string): string => {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}${rand}`;
};

export const createEmptyFestival = (): FestivalConfig => ({
  version: 1,
  id: DEFAULT_FESTIVAL_ID,
  title: "藤龍祭 謎解き巡り",
  subtitle: "高崎健康福祉大学 藤龍祭",
  description: "",
  rules: [],
  prizeInfo: "",
  allClearMessage: "",
  organizer: "藤龍祭実行委員会",
  courses: [],
});

export const createEmptyCourse = (index: number): CourseData => ({
  id: newId("course"),
  name: `コース${index}`,
  area: "",
  description: "",
  color: COURSE_COLORS[(index - 1) % COURSE_COLORS.length],
  icon: "🏮",
  stages: [createEmptyStage(1)],
  battles: [],
});

export const createEmptyStage = (id: number): StageData => ({
  id,
  location: "",
  riddle: "",
  hint: "",
  type: "text",
  answer: "",
  nextLocationHint: "",
});

export const createEmptyBattle = (id: number, afterStageId: number): BattleData => ({
  id,
  afterStageId,
  enemyName: "",
  enemyIcon: "👹",
  enemyMaxHp: 100,
  playerMaxHp: 100,
  damageToEnemy: 25,
  damageToPlayer: 20,
  randomOrder: true,
  questions: [createEmptyQuestion()],
});

export const createEmptyQuestion = (): BattleQuestion => ({
  question: "",
  options: ["", "", "", ""],
  type: "single",
  correctIndex: 0,
});

// ===== 正規化（JSON 読み込み時の防御） =====

const asString = (v: unknown, fallback = ""): string =>
  typeof v === "string" ? v : fallback;
const asNumber = (v: unknown, fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
const asStringArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => asString(x)) : [];
const asOptionalString = (v: unknown): string | undefined =>
  typeof v === "string" && v.length > 0 ? v : undefined;

const isCourseColor = (v: unknown): v is CourseColor =>
  typeof v === "string" && (COURSE_COLORS as readonly string[]).includes(v);

/** 旧データの色名（tailwind色）→ 和色名 */
const LEGACY_COLOR_MAP: Record<string, CourseColor> = {
  blue: "ryu",
  green: "take",
  purple: "fuji",
  yellow: "kin",
  orange: "shu",
  pink: "sakura",
};

const normalizeBgm = (v: unknown) =>
  typeof v === "string" && (BGM_TRACK_IDS as readonly string[]).includes(v)
    ? (v as StageData["bgm"])
    : undefined;

export const normalizeStage = (raw: unknown, fallbackId: number): StageData => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const validTypes: readonly string[] = ["text", "select", "checkbox", "multi-input"];
  const type: StageData["type"] = validTypes.includes(String(r.type))
    ? (r.type as StageData["type"])
    : "text";
  const stage: StageData = {
    id: asNumber(r.id, fallbackId),
    location: asString(r.location),
    riddle: asString(r.riddle),
    hint: asString(r.hint),
    type,
    answer: asString(r.answer),
    nextLocationHint: asString(r.nextLocationHint),
  };
  if (asOptionalString(r.hintUrl)) stage.hintUrl = r.hintUrl as string;
  if (asOptionalString(r.riddleImage)) stage.riddleImage = r.riddleImage as string;
  if (Array.isArray(r.alternateAnswers)) stage.alternateAnswers = asStringArray(r.alternateAnswers);
  if (Array.isArray(r.options)) stage.options = asStringArray(r.options);
  if (typeof r.correctIndex === "number") stage.correctIndex = r.correctIndex;
  if (Array.isArray(r.correctIndices))
    stage.correctIndices = (r.correctIndices as unknown[]).filter((x): x is number => typeof x === "number");
  if (Array.isArray(r.multiAnswers))
    stage.multiAnswers = (r.multiAnswers as unknown[]).map((x) => asStringArray(x));
  if (Array.isArray(r.inputLabels)) stage.inputLabels = asStringArray(r.inputLabels);
  if (asOptionalString(r.explanation)) stage.explanation = r.explanation as string;
  if (r.nextLocationDetail && typeof r.nextLocationDetail === "object") {
    const d = r.nextLocationDetail as Record<string, unknown>;
    const title = asString(d.title);
    const body = asString(d.body);
    if (title || body) stage.nextLocationDetail = { title, body };
  }
  if (r.skipNextLocationScreen === true) stage.skipNextLocationScreen = true;
  const bgm = normalizeBgm(r.bgm);
  if (bgm) stage.bgm = bgm;
  return stage;
};

export const normalizeQuestion = (raw: unknown): BattleQuestion => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const q: BattleQuestion = {
    question: asString(r.question),
    options: asStringArray(r.options),
    type: r.type === "checkbox" ? "checkbox" : "single",
  };
  if (typeof r.correctIndex === "number") q.correctIndex = r.correctIndex;
  if (Array.isArray(r.correctIndices))
    q.correctIndices = (r.correctIndices as unknown[]).filter((x): x is number => typeof x === "number");
  if (q.type === "single" && q.correctIndex === undefined) q.correctIndex = 0;
  if (q.type === "checkbox" && !q.correctIndices) q.correctIndices = [];
  if (asOptionalString(r.explanation)) q.explanation = r.explanation as string;
  if (asOptionalString(r.explanationImage)) q.explanationImage = r.explanationImage as string;
  return q;
};

export const normalizeBattle = (raw: unknown, fallbackId: number): BattleData => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const b: BattleData = {
    id: asNumber(r.id, fallbackId),
    afterStageId: asNumber(r.afterStageId, 1),
    enemyName: asString(r.enemyName),
    enemyMaxHp: Math.max(1, asNumber(r.enemyMaxHp, 100)),
    playerMaxHp: Math.max(1, asNumber(r.playerMaxHp, 100)),
    damageToEnemy: Math.max(1, asNumber(r.damageToEnemy, 25)),
    damageToPlayer: Math.max(0, asNumber(r.damageToPlayer, 20)),
    questions: Array.isArray(r.questions) ? (r.questions as unknown[]).map(normalizeQuestion) : [],
    randomOrder: r.randomOrder !== false,
  };
  if (asOptionalString(r.enemyIcon)) b.enemyIcon = r.enemyIcon as string;
  if (asOptionalString(r.enemyImage)) b.enemyImage = r.enemyImage as string;
  if (typeof r.enemyImageScale === "number" && r.enemyImageScale > 0) b.enemyImageScale = r.enemyImageScale;
  if (r.enemyImageFlip === true) b.enemyImageFlip = true;
  if (asOptionalString(r.enemyImageOffsetY)) b.enemyImageOffsetY = r.enemyImageOffsetY as string;
  if (asOptionalString(r.introMessage)) b.introMessage = r.introMessage as string;
  if (asOptionalString(r.nextLocationHint)) b.nextLocationHint = r.nextLocationHint as string;
  if (asOptionalString(r.victoryMessage)) b.victoryMessage = r.victoryMessage as string;
  const bgm = normalizeBgm(r.battleBgm);
  if (bgm) b.battleBgm = bgm;
  return b;
};

export const normalizeCourse = (raw: unknown, index: number): CourseData => {
  const r = (raw ?? {}) as Record<string, unknown>;
  // id が無いデータ（手書きの festival.json など）は位置から決まる固定 id を振り、起動ごとに変わらないようにする
  const color: CourseColor = isCourseColor(r.color)
    ? r.color
    : LEGACY_COLOR_MAP[asString(r.color)] ?? COURSE_COLORS[index % COURSE_COLORS.length];
  const stages = Array.isArray(r.stages)
    ? (r.stages as unknown[]).map((s, i) => normalizeStage(s, i + 1))
    : [];
  // 旧データ互換: midBattles → battles
  const rawBattles = Array.isArray(r.battles)
    ? (r.battles as unknown[])
    : Array.isArray(r.midBattles)
    ? (r.midBattles as unknown[])
    : [];
  const course: CourseData = {
    id: asString(r.id) || `course-${index + 1}`,
    name: asString(r.name),
    area: asString(r.area) || asString(r.buildings),
    color,
    icon: asString(r.icon) || "🏮",
    stages,
    battles: rawBattles.map((b, i) => normalizeBattle(b, i + 1)),
  };
  if (asOptionalString(r.description)) course.description = r.description as string;
  if (asOptionalString(r.unlockPassword)) course.unlockPassword = r.unlockPassword as string;
  if (asOptionalString(r.completionMessage)) course.completionMessage = r.completionMessage as string;
  return course;
};

export const normalizeFestival = (raw: unknown): FestivalConfig => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const base = createEmptyFestival();
  const festival: FestivalConfig = {
    version: 1,
    // 公開先キーは常に固定（参加者側は DEFAULT_FESTIVAL_ID を読む）
    id: base.id,
    title: asString(r.title) || base.title,
    subtitle: asString(r.subtitle, base.subtitle),
    description: asString(r.description),
    rules: asStringArray(r.rules),
    prizeInfo: asString(r.prizeInfo),
    allClearMessage: asString(r.allClearMessage),
    organizer: asString(r.organizer, base.organizer),
    courses: Array.isArray(r.courses)
      ? (r.courses as unknown[]).map((c, i) => normalizeCourse(c, i))
      : [],
  };
  if (asOptionalString(r.updatedAt)) festival.updatedAt = r.updatedAt as string;
  return festival;
};

// ===== バリデーション =====

export const validateFestival = (festival: FestivalConfig): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];
  const push = (issue: ValidationIssue) => issues.push(issue);

  if (!festival.title.trim()) push({ level: "error", message: "イベント名を入力してください" });
  if (festival.courses.length === 0) push({ level: "error", message: "コースが1つもありません" });

  const seenCourseIds = new Set<string>();
  festival.courses.forEach((course, ci) => {
    const label = course.name.trim() || `コース${ci + 1}`;
    const courseId = course.id;
    if (seenCourseIds.has(courseId)) {
      push({ level: "error", message: `${label}: コースIDが重複しています`, courseId });
    }
    seenCourseIds.add(courseId);
    if (!course.name.trim()) push({ level: "error", message: `コース${ci + 1}: コース名を入力してください`, courseId });
    if (course.stages.length === 0) push({ level: "error", message: `${label}: 謎解きが1つもありません`, courseId });

    const stageIds = new Set<number>();
    course.stages.forEach((stage, si) => {
      const sLabel = `${label} / 謎${si + 1}`;
      if (stage.id !== si + 1) {
        push({ level: "error", message: `${sLabel}: 番号が連番になっていません（${stage.id}）`, courseId, stageId: stage.id });
      }
      if (stageIds.has(stage.id)) {
        push({ level: "error", message: `${sLabel}: 番号が重複しています`, courseId, stageId: stage.id });
      }
      stageIds.add(stage.id);
      if (!stage.location.trim()) push({ level: "warning", message: `${sLabel}: 現在地（ブース名）が空です`, courseId, stageId: stage.id });
      if (!stage.riddle.trim()) push({ level: "error", message: `${sLabel}: 謎の本文が空です`, courseId, stageId: stage.id });
      const type = stage.type ?? "text";
      if (type === "text") {
        if (!stage.answer.trim()) push({ level: "error", message: `${sLabel}: 正解が空です`, courseId, stageId: stage.id });
      } else if (type === "select") {
        const options = stage.options ?? [];
        const opts = options.filter((o) => o.trim());
        if (opts.length < 2) push({ level: "error", message: `${sLabel}: 選択肢を2つ以上入力してください`, courseId, stageId: stage.id });
        if (stage.correctIndex === undefined || stage.correctIndex < 0 || stage.correctIndex >= options.length) {
          push({ level: "error", message: `${sLabel}: 正解の選択肢を選んでください`, courseId, stageId: stage.id });
        } else if (!options[stage.correctIndex]?.trim()) {
          push({ level: "error", message: `${sLabel}: 正解に指定した選択肢が空です`, courseId, stageId: stage.id });
        }
      } else if (type === "checkbox") {
        const options = stage.options ?? [];
        const opts = options.filter((o) => o.trim());
        if (opts.length < 2) push({ level: "error", message: `${sLabel}: 選択肢を2つ以上入力してください`, courseId, stageId: stage.id });
        const correct = stage.correctIndices ?? [];
        if (correct.length === 0) {
          push({ level: "error", message: `${sLabel}: 正解の選択肢を1つ以上選んでください`, courseId, stageId: stage.id });
        } else if (correct.some((i) => i < 0 || i >= options.length)) {
          push({ level: "error", message: `${sLabel}: 正解の指定が選択肢の範囲外です`, courseId, stageId: stage.id });
        } else if (correct.some((i) => !options[i]?.trim())) {
          push({ level: "error", message: `${sLabel}: 正解に指定した選択肢が空です`, courseId, stageId: stage.id });
        }
      } else if (type === "multi-input") {
        if (!stage.multiAnswers || stage.multiAnswers.length === 0) {
          push({ level: "error", message: `${sLabel}: 入力欄を1つ以上追加してください`, courseId, stageId: stage.id });
        } else if (stage.multiAnswers.some((answers) => answers.filter((a) => a.trim()).length === 0)) {
          push({ level: "error", message: `${sLabel}: 各入力欄に正解を入力してください`, courseId, stageId: stage.id });
        }
      }
      const isLast = si === course.stages.length - 1;
      if (!isLast && !stage.nextLocationHint.trim() && !stage.skipNextLocationScreen) {
        push({ level: "warning", message: `${sLabel}: 次の目的地が空です`, courseId, stageId: stage.id });
      }
    });

    const battleIds = new Set<number>();
    course.battles.forEach((battle, bi) => {
      const bLabel = `${label} / 戦闘${bi + 1}`;
      if (battleIds.has(battle.id)) {
        push({ level: "error", message: `${bLabel}: 戦闘IDが重複しています`, courseId, battleId: battle.id });
      }
      battleIds.add(battle.id);
      if (!stageIds.has(battle.afterStageId)) {
        push({ level: "error", message: `${bLabel}: 発生タイミング（謎${battle.afterStageId}の後）が存在しません`, courseId, battleId: battle.id });
      }
      if (course.battles.filter((b) => b.afterStageId === battle.afterStageId).length > 1) {
        push({ level: "error", message: `${bLabel}: 同じ謎の後に複数の戦闘が設定されています`, courseId, battleId: battle.id });
      }
      if (!battle.enemyName.trim()) push({ level: "error", message: `${bLabel}: 敵の名前が空です`, courseId, battleId: battle.id });
      if (!battle.enemyImage && !battle.enemyIcon) push({ level: "warning", message: `${bLabel}: 敵のアイコン・画像が未設定です`, courseId, battleId: battle.id });
      if (battle.questions.length === 0) push({ level: "error", message: `${bLabel}: クイズが1問もありません`, courseId, battleId: battle.id });
      const hitsNeeded = Math.ceil(battle.enemyMaxHp / Math.max(1, battle.damageToEnemy));
      if (battle.questions.length > 0 && battle.questions.length < hitsNeeded) {
        push({
          level: "warning",
          message: `${bLabel}: 全問正解しても敵HPを0にできません（必要正解数 ${hitsNeeded} > 問題数 ${battle.questions.length}）。問題が尽きた場合は正解数が不正解数より多ければ勝利になります`,
          courseId,
          battleId: battle.id,
        });
      }
      battle.questions.forEach((q, qi) => {
        const qLabel = `${bLabel} / 問${qi + 1}`;
        if (!q.question.trim()) push({ level: "error", message: `${qLabel}: 問題文が空です`, courseId, battleId: battle.id });
        const opts = q.options.filter((o) => o.trim());
        if (opts.length < 2) push({ level: "error", message: `${qLabel}: 選択肢を2つ以上入力してください`, courseId, battleId: battle.id });
        if (q.type === "checkbox") {
          const correct = q.correctIndices ?? [];
          if (correct.length === 0) {
            push({ level: "error", message: `${qLabel}: 正解を1つ以上選んでください`, courseId, battleId: battle.id });
          } else if (correct.some((i) => i < 0 || i >= q.options.length)) {
            push({ level: "error", message: `${qLabel}: 正解の指定が選択肢の範囲外です`, courseId, battleId: battle.id });
          } else if (correct.some((i) => !q.options[i]?.trim())) {
            push({ level: "error", message: `${qLabel}: 正解に指定した選択肢が空です`, courseId, battleId: battle.id });
          }
        } else if (q.correctIndex === undefined || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
          push({ level: "error", message: `${qLabel}: 正解の選択肢を選んでください`, courseId, battleId: battle.id });
        } else if (!q.options[q.correctIndex]?.trim()) {
          push({ level: "error", message: `${qLabel}: 正解に指定した選択肢が空です`, courseId, battleId: battle.id });
        }
      });
    });
  });

  return issues;
};

/** 空の選択肢を取り除き、正解インデックスを詰め直す */
const compactOptions = (
  options: string[] | undefined,
  correctIndex: number | undefined,
  correctIndices: number[] | undefined
): { options: string[] | undefined; correctIndex: number | undefined; correctIndices: number[] | undefined } => {
  if (!options) return { options, correctIndex, correctIndices };
  const mapping = new Map<number, number>();
  const kept: string[] = [];
  options.forEach((o, i) => {
    const t = o.trim();
    if (t) {
      mapping.set(i, kept.length);
      kept.push(t);
    }
  });
  return {
    options: kept,
    correctIndex: correctIndex !== undefined ? mapping.get(correctIndex) : undefined,
    correctIndices: correctIndices?.map((i) => mapping.get(i)).filter((i): i is number => i !== undefined),
  };
};

/** 保存用に整える（空の選択肢を除去、謎の番号を振り直し、戦闘の発生タイミングを追従） */
export const tidyFestival = (festival: FestivalConfig): FestivalConfig => {
  const tidy = normalizeFestival(festival);
  tidy.courses = tidy.courses.map((course) => {
    const mapping = new Map<number, number>();
    course.stages.forEach((s, i) => mapping.set(s.id, i + 1));
    const stages = course.stages.map((s, i) => {
      const compact = compactOptions(s.options, s.correctIndex, s.correctIndices);
      const next: StageData = {
        ...s,
        id: i + 1,
        location: s.location.trim(),
        answer: s.answer.trim(),
        alternateAnswers: s.alternateAnswers?.map((a) => a.trim()).filter(Boolean),
        multiAnswers: s.multiAnswers?.map((answers) => answers.map((a) => a.trim()).filter(Boolean)),
        options: compact.options,
        correctIndex: compact.correctIndex,
        correctIndices: compact.correctIndices,
      };
      if (next.alternateAnswers && next.alternateAnswers.length === 0) delete next.alternateAnswers;
      return next;
    });
    return {
      ...course,
      name: course.name.trim(),
      area: course.area.trim(),
      stages,
      battles: course.battles.map((b) => ({
        ...b,
        afterStageId: mapping.get(b.afterStageId) ?? b.afterStageId,
        enemyName: b.enemyName.trim(),
        questions: b.questions.map((q) => {
          const compact = compactOptions(q.options, q.correctIndex, q.correctIndices);
          return {
            ...q,
            question: q.question.trim(),
            options: compact.options ?? [],
            correctIndex: compact.correctIndex,
            correctIndices: compact.correctIndices,
          };
        }),
      })),
    };
  });
  tidy.updatedAt = new Date().toISOString();
  return tidy;
};
