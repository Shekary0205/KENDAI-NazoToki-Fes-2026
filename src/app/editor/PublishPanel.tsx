/**
 * 作成画面: 公開・保存パネル
 *
 * チェック結果 / テストプレイ / サーバーに公開 / 公開中のデータ /
 * JSON で保存・読み込み / 編集パスワードの変更 をまとめたタブ。
 */
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  CloudUpload,
  FileDown,
  FileJson,
  FileUp,
  KeyRound,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react";
import type { FestivalConfig, ValidationIssue } from "../data/festival-types";
import { estimateFestivalSize, normalizeFestival, tidyFestival } from "../data/festival-store";
import {
  changeFestivalPassword,
  fetchPublishedFestival,
  fetchPublishedFestivalMeta,
  publishFestivalToServer,
  type FestivalFetchResult,
  type PublishResult,
} from "../utils/supabase";
import { DRAFT_SIZE_WARN } from "./editor-config";
import { Field, Notice, SectionCard, SmallButton, TextInput } from "./ui";

export interface PublishPanelProps {
  /** 現在の下書き */
  festival: FestivalConfig;
  /** validateFestival の結果 */
  issues: ValidationIssue[];
  /** 下書きを置き換える（このコンポーネント内で確認ダイアログを出してから呼ぶ） */
  onImport: (festival: FestivalConfig, sourceLabel: string) => void;
  /** テストプレイ開始（呼び出し側が新しいタブを開く） */
  onStartPreview: () => void;
}

// ===== ヘルパー =====

const MIGRATION_FILE = "supabase/migrations/20260916_festival_projects.sql";

const formatBytes = (bytes: number): string => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
};

const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return "日時不明";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const todayStamp = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
};

/** サーバー未セットアップ時の案内 */
function SetupGuide() {
  return (
    <Notice tone="warn">
      <p className="font-semibold">サーバーがまだセットアップされていません</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-5">
        <li>
          <code className="break-all rounded bg-white/70 px-1 text-xs">{MIGRATION_FILE}</code>{" "}
          をテキストエディタで開き、ファイル内の{" "}
          <code className="rounded bg-white/70 px-1 text-xs">v_password := 'CHANGE-ME'</code>{" "}
          を実行委員会だけが知る編集パスワード（8文字以上）に書き換えます。
        </li>
        <li>Supabase ダッシュボードの「SQL Editor」でそのファイル全体を実行します。</li>
        <li>この画面に戻り、設定した編集パスワードを入力して公開します。</li>
      </ol>
    </Notice>
  );
}

/** チェック結果の一覧 */
function IssueList({ items }: { items: ValidationIssue[] }) {
  return (
    <ul className="mt-1 max-h-60 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs sm:text-sm">
      {items.map((issue, i) => (
        <li key={`${issue.courseId ?? ""}-${issue.stageId ?? ""}-${issue.battleId ?? ""}-${i}`} className="break-words">
          {issue.message}
        </li>
      ))}
    </ul>
  );
}

// ===== 本体 =====

export default function PublishPanel({ festival, issues, onImport, onStartPreview }: PublishPanelProps): JSX.Element {
  const errors = useMemo(() => issues.filter((i) => i.level === "error"), [issues]);
  const warnings = useMemo(() => issues.filter((i) => i.level === "warning"), [issues]);
  const hasErrors = errors.length > 0;

  const draftSize = useMemo(() => estimateFestivalSize(festival), [festival]);
  const sizeTooLarge = draftSize > DRAFT_SIZE_WARN;

  // --- サーバーに公開 ---
  const [publishPassword, setPublishPassword] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{ result: PublishResult; publishedAt: string | null } | null>(null);
  /** 公開直後に参加者側（anon）から読めるかを確認した結果。null = 未確認 */
  const [publishVisible, setPublishVisible] = useState<boolean | null>(null);

  const handlePublish = async () => {
    if (publishing || hasErrors) return;
    if (!window.confirm("現在の公開データを上書きします。よろしいですか？")) return;
    setPublishing(true);
    setPublishResult(null);
    try {
      const tidy = tidyFestival(festival);
      const result = await publishFestivalToServer(tidy, publishPassword.trim());
      setPublishResult({
        result,
        publishedAt: result.status === "ok" ? result.updatedAt ?? tidy.updatedAt ?? null : null,
      });
      setPublishVisible(null);
      if (result.status === "ok") {
        // 参加者と同じ読み取り経路で見えるかを確認する（読み取りポリシーの不備を検出）
        const check = await fetchPublishedFestivalMeta(festival.id);
        setPublishVisible(check.status === "ok");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setPublishResult({ result: { status: "error", message }, publishedAt: null });
    } finally {
      setPublishing(false);
    }
  };

  // --- 公開中のデータ ---
  const [fetching, setFetching] = useState(false);
  const [fetchResult, setFetchResult] = useState<FestivalFetchResult | null>(null);

  const handleFetchPublished = async () => {
    if (fetching) return;
    setFetching(true);
    setFetchResult(null);
    try {
      const result = await fetchPublishedFestival(festival.id);
      setFetchResult(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setFetchResult({ status: "error", message });
    } finally {
      setFetching(false);
    }
  };

  const handleImportPublished = () => {
    if (!fetchResult || fetchResult.status !== "ok") return;
    if (!window.confirm("現在の下書きは上書きされます。公開中のデータを読み込みますか？")) return;
    onImport(normalizeFestival(fetchResult.data), "サーバーの公開データ");
  };

  // --- JSON 保存・読み込み ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const handleExport = () => {
    setExportMessage(null);
    try {
      const tidy = tidyFestival(festival);
      const json = JSON.stringify(tidy, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const fileName = `festival-${festival.id}-${todayStamp()}.json`;
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportMessage(`${fileName} を書き出しました`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setExportMessage(`書き出しに失敗しました: ${message}`);
    }
  };

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 同じファイルを続けて選べるようにリセット
    e.target.value = "";
    if (!file) return;
    setImportError(null);

    const reader = new FileReader();
    reader.onerror = () => setImportError("ファイルを読み込めませんでした");
    reader.onload = () => {
      try {
        const text = typeof reader.result === "string" ? reader.result : "";
        const raw: unknown = JSON.parse(text);
        if (!raw || typeof raw !== "object" || Array.isArray(raw) || !Array.isArray((raw as { courses?: unknown }).courses)) {
          setImportError("謎解きデータの形式ではありません（courses がありません）");
          return;
        }
        const data = normalizeFestival(raw);
        const courseCount = data.courses.length;
        if (
          !window.confirm(
            `「${data.title}」（コース ${courseCount} 件）を読み込みます。現在の下書きは上書きされます。よろしいですか？`
          )
        ) {
          return;
        }
        onImport(data, "JSON ファイル");
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setImportError(`JSON の解析に失敗しました: ${message}`);
      }
    };
    reader.readAsText(file);
  };

  // --- 編集パスワードの変更 ---
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);
  const [changeResult, setChangeResult] = useState<PublishResult | null>(null);

  const passwordProblem: string | null = (() => {
    if (!oldPassword && !newPassword && !confirmPassword) return null;
    if (!oldPassword) return "現在のパスワードを入力してください";
    if (newPassword.length < 8) return "新しいパスワードは8文字以上にしてください";
    if (newPassword !== confirmPassword) return "新しいパスワードと確認用が一致しません";
    return null;
  })();
  const canChangePassword =
    !changing && oldPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

  const handleChangePassword = async () => {
    if (!canChangePassword) return;
    setChanging(true);
    setChangeResult(null);
    try {
      const result = await changeFestivalPassword(festival.id, oldPassword.trim(), newPassword.trim());
      setChangeResult(result);
      if (result.status === "ok") {
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setChangeResult({ status: "error", message });
    } finally {
      setChanging(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. チェック結果 */}
      <SectionCard
        title="チェック結果"
        description="公開前に下書きの内容を自動チェックします"
        tone={hasErrors ? "shu" : warnings.length > 0 ? "default" : "take"}
      >
        {!hasErrors && warnings.length === 0 && (
          <Notice tone="success">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={16} aria-hidden="true" />
              問題は見つかりませんでした。公開できます。
            </span>
          </Notice>
        )}
        {hasErrors && (
          <Notice tone="error">
            <p className="font-semibold">エラー {errors.length} 件（修正するまで公開できません）</p>
            <IssueList items={errors} />
          </Notice>
        )}
        {warnings.length > 0 && (
          <Notice tone="warn">
            <p className="font-semibold">注意 {warnings.length} 件（公開はできますが確認をおすすめします）</p>
            <IssueList items={warnings} />
          </Notice>
        )}
      </SectionCard>

      {/* 2. テストプレイ */}
      <SectionCard title="テストプレイ" tone="fuji">
        <p className="text-sm leading-relaxed text-sumi">
          下書きの内容で実際にプレイして確認できます（新しいタブで開きます）。
        </p>
        <div className="flex flex-wrap gap-2">
          <SmallButton tone="primary" onClick={onStartPreview}>
            <Play size={16} aria-hidden="true" />
            テストプレイを開く
          </SmallButton>
        </div>
      </SectionCard>

      {/* 3. サーバーに公開 */}
      <SectionCard title="サーバーに公開" description="参加者に配信する本番データを更新します" tone="fuji">
        <Notice tone="info">
          参加者のスマホはアプリ起動時にサーバーの公開データを読み込みます。公開すると即座に反映されます。
        </Notice>

        <div className="rounded-md border border-fuji/20 bg-washi px-3 py-2 text-sm text-sumi">
          下書きの概算サイズ: <span className="font-semibold text-ink">{formatBytes(draftSize)}</span>
          <span className="ml-1 text-xs text-sumi/70">（目安: {formatBytes(DRAFT_SIZE_WARN)} 以下）</span>
        </div>
        {sizeTooLarge && (
          <Notice tone="warn">
            画像が大きすぎる可能性があります。画像を減らすか小さくしてください。
          </Notice>
        )}

        <Field label="編集パスワード" help="サーバーのセットアップ時に設定したパスワードです。">
          <TextInput
            type="password"
            value={publishPassword}
            onChange={setPublishPassword}
            placeholder="編集パスワード"
            disabled={publishing}
          />
        </Field>

        {hasErrors && (
          <p className="text-sm text-shu">
            エラーが {errors.length} 件あるため公開できません。「チェック結果」を確認して修正してください。
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <SmallButton
            tone="primary"
            onClick={handlePublish}
            disabled={publishing || hasErrors || publishPassword.length === 0}
            title={hasErrors ? "エラーを修正してください" : publishPassword.length === 0 ? "編集パスワードを入力してください" : undefined}
          >
            <CloudUpload size={16} aria-hidden="true" />
            {publishing ? "公開中..." : "公開する"}
          </SmallButton>
        </div>

        {publishResult && publishResult.result.status === "ok" && publishVisible !== false && (
          <Notice tone="success">
            公開しました（{formatDateTime(publishResult.publishedAt)}）
            {publishVisible === true && " ／ 参加者側からの読み取りも確認できました"}
          </Notice>
        )}
        {publishResult && publishResult.result.status === "ok" && publishVisible === false && (
          <Notice tone="error">
            <p className="font-semibold">保存はされましたが、参加者側からデータを読み取れません。</p>
            <p className="mt-1">
              テーブル <code className="rounded bg-white/70 px-1 text-xs">festival_projects</code> の読み取りポリシーが無い可能性があります。Supabase の SQL Editor で次を実行してください。
            </p>
            <pre className="mt-1 overflow-x-auto rounded bg-white/70 p-2 text-xs">{`create policy "festival_projects_public_read"
  on public.festival_projects for select
  to anon, authenticated using (true);`}</pre>
          </Notice>
        )}
        {publishResult && publishResult.result.status === "wrong-password" && (
          <Notice tone="error">
            <p className="font-semibold">編集パスワードが違います</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              <li>有効なのは、SQL を最後に実行したときの <code className="rounded bg-white/70 px-1 text-xs">v_password</code> の値です</li>
              <li>全角文字や前後の空白が混ざっていないか確認してください</li>
              <li>分からなくなったときは、SQL ファイルの <code className="rounded bg-white/70 px-1 text-xs">v_password</code> を書き換えて SQL Editor でファイル全体を再実行すると、その値に設定し直せます</li>
            </ul>
          </Notice>
        )}
        {publishResult && publishResult.result.status === "no-secret" && (
          <Notice tone="warn">
            編集パスワードがまだ設定されていません。SQL ファイルの <code className="rounded bg-white/70 px-1 text-xs">v_password</code> を書き換えて、SQL Editor でファイル全体を実行してください。
          </Notice>
        )}
        {publishResult && publishResult.result.status === "not-setup" && <SetupGuide />}
        {publishResult && publishResult.result.status === "error" && (
          <Notice tone="error">公開に失敗しました: {publishResult.result.message}</Notice>
        )}
      </SectionCard>

      {/* 4. 公開中のデータ */}
      <SectionCard title="公開中のデータ" description="サーバーで現在公開されている内容を確認します">
        <div className="flex flex-wrap gap-2">
          <SmallButton tone="secondary" onClick={handleFetchPublished} disabled={fetching}>
            <RefreshCw size={16} aria-hidden="true" className={fetching ? "animate-spin" : ""} />
            {fetching ? "確認中..." : "公開中のデータを確認"}
          </SmallButton>
        </div>

        {fetchResult && fetchResult.status === "ok" && (
          <div className="space-y-3">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md border border-fuji/20 bg-washi px-3 py-2 text-sm">
              <dt className="text-sumi/80">タイトル</dt>
              <dd className="break-words font-semibold text-ink">{fetchResult.data.title || "（無題）"}</dd>
              <dt className="text-sumi/80">コース数</dt>
              <dd className="text-ink">{Array.isArray(fetchResult.data.courses) ? fetchResult.data.courses.length : 0}</dd>
              <dt className="text-sumi/80">更新日時</dt>
              <dd className="text-ink">{formatDateTime(fetchResult.updatedAt ?? fetchResult.data.updatedAt)}</dd>
            </dl>
            <div className="flex flex-wrap gap-2">
              <SmallButton tone="secondary" onClick={handleImportPublished}>
                <Server size={16} aria-hidden="true" />
                公開中のデータを下書きに読み込む
              </SmallButton>
            </div>
          </div>
        )}
        {fetchResult && fetchResult.status === "not-found" && <Notice tone="info">まだ公開されていません</Notice>}
        {fetchResult && fetchResult.status === "not-setup" && <SetupGuide />}
        {fetchResult && fetchResult.status === "error" && (
          <Notice tone="error">取得に失敗しました: {fetchResult.message}</Notice>
        )}
      </SectionCard>

      {/* 5. JSON で保存・読み込み */}
      <SectionCard title="JSON で保存・読み込み" description="バックアップや別の端末への持ち運びに使えます">
        <div className="flex flex-wrap gap-2">
          <SmallButton tone="secondary" onClick={handleExport}>
            <FileDown size={16} aria-hidden="true" />
            JSON を書き出す
          </SmallButton>
          <SmallButton tone="secondary" onClick={() => fileInputRef.current?.click()}>
            <FileUp size={16} aria-hidden="true" />
            JSON を読み込む
          </SmallButton>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            className="hidden"
            aria-label="JSON ファイルを選択"
          />
        </div>
        {exportMessage && (
          <Notice tone={exportMessage.startsWith("書き出しに失敗") ? "error" : "success"}>{exportMessage}</Notice>
        )}
        {importError && <Notice tone="error">{importError}</Notice>}
        <Notice tone="info">
          <span className="inline-flex items-start gap-1.5">
            <FileJson size={16} aria-hidden="true" className="mt-0.5 flex-shrink-0" />
            <span>
              書き出した JSON を{" "}
              <code className="rounded bg-white/70 px-1 text-xs">public/festival.json</code>{" "}
              として配置してデプロイすると、サーバーを使わずに公開することもできます（サーバーの公開データがある場合はそちらが優先されます）。
            </span>
          </span>
        </Notice>
      </SectionCard>

      {/* 6. 編集パスワードの変更 */}
      <SectionCard title="編集パスワードの変更" description="サーバーに公開するときに使うパスワードを変更します">
        <Field label="現在のパスワード" required>
          <TextInput type="password" value={oldPassword} onChange={setOldPassword} disabled={changing} />
        </Field>
        <Field label="新しいパスワード" required help="8文字以上">
          <TextInput type="password" value={newPassword} onChange={setNewPassword} disabled={changing} />
        </Field>
        <Field label="新しいパスワード（確認）" required>
          <TextInput type="password" value={confirmPassword} onChange={setConfirmPassword} disabled={changing} />
        </Field>
        {passwordProblem && <p className="text-sm text-shu">{passwordProblem}</p>}
        <div className="flex flex-wrap gap-2">
          <SmallButton tone="primary" onClick={handleChangePassword} disabled={!canChangePassword}>
            <KeyRound size={16} aria-hidden="true" />
            {changing ? "変更中..." : "パスワードを変更する"}
          </SmallButton>
        </div>
        {changeResult && changeResult.status === "ok" && <Notice tone="success">編集パスワードを変更しました</Notice>}
        {changeResult && changeResult.status === "wrong-password" && (
          <Notice tone="error">現在のパスワードが違います</Notice>
        )}
        {changeResult && changeResult.status === "no-secret" && (
          <Notice tone="warn">編集パスワードがまだ設定されていません。SQL ファイルを実行してください。</Notice>
        )}
        {changeResult && changeResult.status === "not-setup" && <SetupGuide />}
        {changeResult && changeResult.status === "error" && (
          <Notice tone="error">変更に失敗しました: {changeResult.message}</Notice>
        )}
      </SectionCard>
    </div>
  );
}
