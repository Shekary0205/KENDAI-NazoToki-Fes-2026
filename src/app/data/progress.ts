/**
 * プレイヤーの進行状況（localStorage）
 */
import { recordClearedCourseToServer } from "../utils/supabase";
import { getFestivalSource, isPreviewMode } from "./festival-store";

const BASE_KEY_CLEARED = "clearedCourses";
const BASE_KEY_UNLOCKED = "unlockedCourses";
const BASE_KEY_PROGRESS = "courseProgress";
const KEY_ACCOUNT = "participantAccount";
const KEY_CLEAR_TOKEN = "courseClearToken";

const hasWindow = () => typeof window !== "undefined";

/** テストプレイ中は進行状況を別のキーに保存し、本番の進行状況を汚さない */
const scoped = (key: string): string => (isPreviewMode() ? `preview.${key}` : key);

/** localStorage への書き込み（プライベートモード等で失敗しても例外を投げない） */
const setItem = (key: string, value: string): boolean => {
  if (!hasWindow()) return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

const removeItem = (key: string): void => {
  if (!hasWindow()) return;
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
};

/** 答えを正規化する（全角→半角、カタカナ→ひらがな、空白除去、小文字化） */
export const normalizeAnswer = (answer: string): string => {
  return answer
    .toLowerCase()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
    .replace(/[ァ-ン]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0x60))
    .replace(/〜|～|~$/g, "")
    .replace(/\s+/g, "");
};

// ===== クリア状態 =====
export const getClearedCourses = (): string[] => {
  if (!hasWindow()) return [];
  try {
    const raw = localStorage.getItem(scoped(BASE_KEY_CLEARED));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
};

export const markCourseAsCleared = (courseId: string): void => {
  const cleared = getClearedCourses();
  if (!cleared.includes(courseId)) {
    cleared.push(courseId);
    setItem(scoped(BASE_KEY_CLEARED), JSON.stringify(cleared));
  }
  // テストプレイ中は本番の集計を汚さない
  if (getFestivalSource() === "preview") return;
  const account = loadParticipantAccount();
  if (account) {
    void recordClearedCourseToServer(account.participantId, courseId);
  }
};

// ===== クリア画面への遷移トークン（URL 直打ちでのクリア扱いを防ぐ） =====

/** 謎解き／戦闘を突破した直後に呼び、クリア画面へ進む権利を記録する */
export const grantCourseClear = (courseId: string): void => {
  if (!hasWindow()) return;
  try {
    sessionStorage.setItem(KEY_CLEAR_TOKEN, courseId);
  } catch {
    // ignore
  }
};

/** クリア画面で呼ぶ。権利があれば消費して true */
export const consumeCourseClear = (courseId: string): boolean => {
  if (!hasWindow()) return false;
  try {
    const token = sessionStorage.getItem(KEY_CLEAR_TOKEN);
    if (token !== courseId) return false;
    sessionStorage.removeItem(KEY_CLEAR_TOKEN);
    return true;
  } catch {
    return false;
  }
};

/** サーバーから取得したクリア済みリストをローカルに書き戻す */
export const setClearedCoursesLocally = (courseIds: string[]): void => {
  setItem(scoped(BASE_KEY_CLEARED), JSON.stringify(courseIds));
};

export const isCourseCleared = (courseId: string): boolean =>
  getClearedCourses().includes(courseId);

/** 与えられたコース一覧をすべてクリアしているか */
export const isAllCoursesCleared = (courseIds: string[]): boolean => {
  if (courseIds.length === 0) return false;
  const cleared = new Set(getClearedCourses());
  return courseIds.every((id) => cleared.has(id));
};

export const resetProgress = (): void => {
  removeItem(scoped(BASE_KEY_CLEARED));
  removeItem(scoped(BASE_KEY_PROGRESS));
  removeItem(scoped(BASE_KEY_UNLOCKED));
};

// ===== 途中保存 =====
export interface GameProgress {
  currentPath: string;
  savedAt: string;
}

export const saveGameProgress = (path: string): void => {
  if (!hasWindow()) return;
  const progress: GameProgress = {
    currentPath: path,
    savedAt: new Date().toLocaleString("ja-JP"),
  };
  setItem(scoped(BASE_KEY_PROGRESS), JSON.stringify(progress));
};

export const loadGameProgress = (): GameProgress | null => {
  if (!hasWindow()) return null;
  try {
    const raw = localStorage.getItem(scoped(BASE_KEY_PROGRESS));
    return raw ? (JSON.parse(raw) as GameProgress) : null;
  } catch {
    return null;
  }
};

export const clearGameProgress = (): void => {
  removeItem(scoped(BASE_KEY_PROGRESS));
};

// ===== 参加者アカウント =====
export interface ParticipantAccount {
  /** 引き継ぎ用コード（自動生成） */
  participantId: string;
  /** ニックネーム */
  name: string;
  createdAt: string;
}

/** 引き継ぎコードを生成する（読み間違えにくい英数字8文字） */
export const generateParticipantId = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const buf = new Uint8Array(8);
  if (hasWindow() && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < buf.length; i++) out += chars[buf[i] % chars.length];
  return `${out.slice(0, 4)}-${out.slice(4)}`;
};

export const saveParticipantAccount = (participantId: string, name: string): void => {
  if (!hasWindow()) return;
  const account: ParticipantAccount = {
    participantId,
    name,
    createdAt: new Date().toLocaleString("ja-JP"),
  };
  setItem(KEY_ACCOUNT, JSON.stringify(account));
};

export const loadParticipantAccount = (): ParticipantAccount | null => {
  if (!hasWindow()) return null;
  try {
    const raw = localStorage.getItem(KEY_ACCOUNT);
    return raw ? (JSON.parse(raw) as ParticipantAccount) : null;
  } catch {
    return null;
  }
};

// ===== パスワード解除状態 =====
export const getUnlockedCourses = (): string[] => {
  if (!hasWindow()) return [];
  try {
    const raw = localStorage.getItem(scoped(BASE_KEY_UNLOCKED));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
};

export const unlockCourse = (courseId: string): void => {
  const unlocked = getUnlockedCourses();
  if (!unlocked.includes(courseId)) {
    unlocked.push(courseId);
    setItem(scoped(BASE_KEY_UNLOCKED), JSON.stringify(unlocked));
  }
};

export const isCourseUnlocked = (courseId: string): boolean =>
  getUnlockedCourses().includes(courseId);
