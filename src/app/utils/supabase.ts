/** Supabase REST API を直接呼び出す軽量クライアント */

import type { FestivalConfig } from "../data/festival-types";

const SUPABASE_URL = "https://kbqsdmladecqxgejlriq.supabase.co";
const SUPABASE_KEY = "sb_publishable_zAJM2jddcjU-MSUL0CXXFQ_pR1w47YZ";

const baseHeaders = {
  "Content-Type": "application/json",
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
};

const DEFAULT_TIMEOUT_MS = 10000;

/** タイムアウト付き fetch（応答が無いまま画面が固まるのを防ぐ） */
async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// ===== 参加者 =====

/** 参加者アカウントを登録（既存の引き継ぎコードは無視）。
 *  Prefer: resolution=ignore-duplicates により重複は 201 で静かに無視される（旧構成の 409 も成功扱い） */
export async function registerAccountToServer(
  participantId: string,
  name: string
): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/accounts`, {
      method: "POST",
      headers: {
        ...baseHeaders,
        Prefer: "resolution=ignore-duplicates",
      },
      body: JSON.stringify({
        student_id: participantId,
        name,
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
      }),
    });
    return res.ok || res.status === 409;
  } catch (err) {
    console.error("Account registration failed:", err);
    return false;
  }
}

/** コースのクリア記録を送信する（同じ組み合わせは静かに無視される） */
export async function recordClearedCourseToServer(
  participantId: string,
  courseId: string
): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/cleared_departments`, {
      method: "POST",
      headers: {
        ...baseHeaders,
        Prefer: "resolution=ignore-duplicates",
      },
      body: JSON.stringify({
        student_id: participantId,
        department_id: courseId,
      }),
    });
    return res.ok || res.status === 409;
  } catch (err) {
    console.error("Cleared course record failed:", err);
    return false;
  }
}

export type LoginResult = "ok" | "not-found" | "error";

/** 引き継ぎコード + ニックネームで既存アカウントを検証する。
 *  verify_participant RPC があればそれを使い（accounts を anon から隠せる）、無ければ直接検索する */
export async function verifyAccountLogin(
  participantId: string,
  name: string
): Promise<LoginResult> {
  try {
    const rpc = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/rpc/verify_participant`, {
      method: "POST",
      headers: baseHeaders,
      body: JSON.stringify({ p_id: participantId, p_name: name }),
    });
    if (rpc.ok) {
      const found = await rpc.json();
      return found === true ? "ok" : "not-found";
    }
    const body = await rpc.json().catch(() => null);
    const missingRpc = rpc.status === 404 && (!body?.code || body.code === "PGRST202");
    if (!missingRpc) return "error";
  } catch (err) {
    console.error("verify_participant failed:", err);
    return "error";
  }
  // RPC 未作成: 従来どおり accounts を直接検索
  try {
    const url =
      `${SUPABASE_URL}/rest/v1/accounts` +
      `?student_id=eq.${encodeURIComponent(participantId)}` +
      `&name=eq.${encodeURIComponent(name)}` +
      `&select=student_id&limit=1`;
    const res = await fetchWithTimeout(url, { method: "GET", headers: baseHeaders });
    if (!res.ok) return "error";
    const rows: Array<{ student_id: string }> = await res.json();
    return rows.length > 0 ? "ok" : "not-found";
  } catch (err) {
    console.error("Account login verification failed:", err);
    return "error";
  }
}

/** サーバー上のクリア済みコースIDリストを取得する（通信失敗時は null） */
export async function fetchClearedCoursesFromServer(
  participantId: string
): Promise<string[] | null> {
  try {
    const url =
      `${SUPABASE_URL}/rest/v1/cleared_departments` +
      `?student_id=eq.${encodeURIComponent(participantId)}` +
      `&select=department_id`;
    const res = await fetchWithTimeout(url, { method: "GET", headers: baseHeaders });
    if (!res.ok) return null;
    const rows: Array<{ department_id: string }> = await res.json();
    return rows.map((r) => r.department_id);
  } catch (err) {
    console.error("Fetching cleared courses failed:", err);
    return null;
  }
}

// ===== 謎解きデータの公開 =====

export type FestivalFetchResult =
  | { status: "ok"; data: FestivalConfig; updatedAt: string | null }
  | { status: "not-found" }
  | { status: "not-setup" }
  | { status: "error"; message: string };

/** サーバーに公開されている謎解きデータを取得する */
export async function fetchPublishedFestival(
  festivalId: string,
  timeoutMs = 8000
): Promise<FestivalFetchResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url =
      `${SUPABASE_URL}/rest/v1/festival_projects` +
      `?id=eq.${encodeURIComponent(festivalId)}` +
      `&select=data,updated_at&limit=1`;
    const res = await fetch(url, {
      method: "GET",
      headers: baseHeaders,
      signal: controller.signal,
    });
    if (res.status === 404) return { status: "not-setup" };
    if (!res.ok) {
      return { status: "error", message: `HTTP ${res.status}` };
    }
    const rows: Array<{ data: FestivalConfig; updated_at: string | null }> = await res.json();
    if (rows.length === 0) return { status: "not-found" };
    return { status: "ok", data: rows[0].data, updatedAt: rows[0].updated_at };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: "error", message };
  } finally {
    clearTimeout(timer);
  }
}

export type FestivalMetaResult =
  | { status: "ok"; updatedAt: string | null }
  | { status: "not-found" }
  | { status: "not-setup" }
  | { status: "error"; message: string };

/** 公開データの更新日時だけを取得する（本文をダウンロードする前の更新確認用） */
export async function fetchPublishedFestivalMeta(
  festivalId: string,
  timeoutMs = 6000
): Promise<FestivalMetaResult> {
  try {
    const url =
      `${SUPABASE_URL}/rest/v1/festival_projects` +
      `?id=eq.${encodeURIComponent(festivalId)}` +
      `&select=updated_at&limit=1`;
    const res = await fetchWithTimeout(url, { method: "GET", headers: baseHeaders }, timeoutMs);
    if (res.status === 404) return { status: "not-setup" };
    if (!res.ok) return { status: "error", message: `HTTP ${res.status}` };
    const rows: Array<{ updated_at: string | null }> = await res.json();
    if (rows.length === 0) return { status: "not-found" };
    return { status: "ok", updatedAt: rows[0].updated_at };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: "error", message };
  }
}

export type PublishResult =
  | { status: "ok"; updatedAt: string | null }
  | { status: "not-setup" }
  | { status: "no-secret" }
  | { status: "wrong-password" }
  | { status: "error"; message: string };

/** RPC のエラー応答を種類分けする。
 *  PGRST202（関数が存在しない）→ 未セットアップ、'invalid password' → パスワード違い、それ以外はメッセージ付きエラー */
async function mapRpcError(res: Response): Promise<PublishResult> {
  const body = await res.json().catch(() => null);
  const code: string | undefined = body?.code;
  const message: string = body?.message || body?.hint || `HTTP ${res.status}`;
  if (/invalid password/i.test(message)) return { status: "wrong-password" };
  if (/secret not configured/i.test(message)) return { status: "no-secret" };
  if (code === "PGRST202" || (res.status === 404 && !code)) return { status: "not-setup" };
  return { status: "error", message: code ? `${message}（${code}）` : message };
}

/** 編集パスワードを添えて謎解きデータをサーバーに公開する（RPC: publish_festival） */
export async function publishFestivalToServer(
  festival: FestivalConfig,
  password: string
): Promise<PublishResult> {
  try {
    const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/rpc/publish_festival`, {
      method: "POST",
      headers: baseHeaders,
      body: JSON.stringify({
        p_id: festival.id,
        p_password: password,
        p_title: festival.title,
        p_data: festival,
      }),
    });
    if (!res.ok) return mapRpcError(res);
    const body = await res.json().catch(() => null);
    return { status: "ok", updatedAt: body?.updated_at ?? null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: "error", message };
  }
}

/** 編集パスワードを変更する（RPC: change_festival_password） */
export async function changeFestivalPassword(
  festivalId: string,
  oldPassword: string,
  newPassword: string
): Promise<PublishResult> {
  try {
    const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/rpc/change_festival_password`, {
      method: "POST",
      headers: baseHeaders,
      body: JSON.stringify({
        p_id: festivalId,
        p_old: oldPassword,
        p_new: newPassword,
      }),
    });
    if (!res.ok) return mapRpcError(res);
    return { status: "ok", updatedAt: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: "error", message };
  }
}
