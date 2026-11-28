import { useState } from "react";
import { Settings, Map, UploadCloud, ExternalLink, Play, Plus, AlertTriangle, CheckCircle2 } from "lucide-react";
import EditorGate from "./EditorGate";
import { EditorProvider, useEditor } from "./editor-context";
import FestivalSettingsForm from "./FestivalSettingsForm";
import CourseEditor from "./CourseEditor";
import PublishPanel from "./PublishPanel";
import { COURSE_PALETTES } from "../theme/palette";
import { startPreview, tidyFestival } from "../data/festival-store";
import { SmallButton, Notice } from "./ui";

type Tab = "settings" | "courses" | "publish";

const TABS: Array<{ key: Tab; label: string; icon: typeof Settings }> = [
  { key: "settings", label: "基本設定", icon: Settings },
  { key: "courses", label: "コース", icon: Map },
  { key: "publish", label: "公開・保存", icon: UploadCloud },
];

function openPreview(festivalToPreview: ReturnType<typeof tidyFestival>) {
  const ok = startPreview(festivalToPreview);
  if (!ok) {
    window.alert("プレビュー用データを保存できませんでした（容量超過の可能性があります）");
    return;
  }
  const url = "/?preview=1";
  // 新しいタブで開く。ポップアップがブロックされた場合は同じタブで開く（バナーから作成画面に戻れる）
  const win = window.open(url, "_blank");
  if (!win) {
    window.location.assign(url);
  }
}

function EditorShell() {
  const {
    festival,
    initializing,
    issues,
    errorCount,
    warningCount,
    savedAt,
    saveFailed,
    externalUpdate,
    adoptExternalDraft,
    keepLocalDraft,
    selectedCourseId,
    selectCourse,
    addCourse,
    moveCourse,
    replaceFestival,
  } = useEditor();
  const [tab, setTab] = useState<Tab>("courses");

  const selectedCourse = festival.courses.find((c) => c.id === selectedCourseId) ?? null;

  if (initializing) {
    return (
      <div className="min-h-screen washi-texture flex items-center justify-center">
        <p className="text-sumi animate-pulse">下書きを準備しています…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen washi-texture">
      {/* ヘッダー */}
      <header className="sticky top-0 z-40 border-b border-fuji/20 bg-washi/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-brush text-2xl text-fuji-deep">藤龍祭</span>
            <div className="min-w-0">
              <p className="font-mincho text-sm font-bold text-ink truncate">謎解き作成画面</p>
              <p className="text-[11px] text-sumi/70 truncate">
                {saveFailed
                  ? "⚠ 自動保存に失敗（容量超過の可能性）"
                  : savedAt
                  ? `自動保存 ${savedAt}`
                  : "変更すると自動保存されます"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                errorCount > 0
                  ? "bg-shu-light text-shu-deep"
                  : warningCount > 0
                  ? "bg-kin-light text-kin-deep"
                  : "bg-take-light text-take-deep"
              }`}
            >
              {errorCount > 0 ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              {errorCount > 0 ? `エラー ${errorCount}` : warningCount > 0 ? `注意 ${warningCount}` : "問題なし"}
            </span>
            <SmallButton tone="primary" onClick={() => openPreview(tidyFestival(festival))}>
              <Play className="h-3.5 w-3.5" />
              テストプレイ
            </SmallButton>
            <a
              href="/"
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1 rounded-md border border-fuji/30 bg-white px-2.5 py-1.5 text-xs font-semibold text-fuji-deep hover:bg-fuji-light"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              参加者画面
            </a>
          </div>
        </div>
        {/* タブ */}
        <nav className="mx-auto flex max-w-6xl px-2">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                tab === key ? "border-fuji text-fuji-deep" : "border-transparent text-sumi/70 hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        {externalUpdate && (
          <div className="mb-4">
            <Notice tone="warn">
              <p className="font-semibold">別のタブで下書きが更新されました。</p>
              <p className="mt-1">このタブの自動保存は一時停止しています。どちらの内容を使うか選んでください。</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <SmallButton tone="primary" onClick={adoptExternalDraft}>
                  別のタブの内容を読み込む
                </SmallButton>
                <SmallButton tone="danger" onClick={() => {
                  if (window.confirm("別のタブで行った変更は失われます。このタブの内容で上書きしますか？")) keepLocalDraft();
                }}>
                  このタブの内容で上書きする
                </SmallButton>
              </div>
            </Notice>
          </div>
        )}
        {tab === "settings" && <FestivalSettingsForm />}

        {tab === "publish" && (
          <PublishPanel
            festival={festival}
            issues={issues}
            onImport={replaceFestival}
            onStartPreview={() => openPreview(tidyFestival(festival))}
          />
        )}

        {tab === "courses" && (
          <div className="grid gap-5 md:grid-cols-[260px_1fr]">
            {/* コース一覧 */}
            <aside className="space-y-3 md:sticky md:top-[104px] md:self-start">
              <div className="flex items-center justify-between">
                <h2 className="font-mincho text-base font-bold text-ink">コース一覧</h2>
                <SmallButton tone="primary" onClick={addCourse}>
                  <Plus className="h-3.5 w-3.5" />
                  追加
                </SmallButton>
              </div>
              {festival.courses.length === 0 && (
                <Notice tone="info">コースがありません。「追加」から作成してください。</Notice>
              )}
              <ul className="space-y-1.5">
                {festival.courses.map((course, idx) => {
                  const palette = COURSE_PALETTES[course.color];
                  const selected = course.id === selectedCourseId;
                  const courseErrors = issues.filter((i) => i.courseId === course.id && i.level === "error").length;
                  return (
                    <li key={course.id}>
                      <div
                        className={`flex items-center gap-2 rounded-lg border px-2 py-2 transition-colors ${
                          selected ? `bg-white shadow ${palette.border} border-2` : "border-fuji/15 bg-white/70 hover:bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectCourse(course.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <span className="text-2xl leading-none">{course.icon}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink">
                              {course.name || `（コース${idx + 1}）`}
                            </span>
                            <span className="block truncate text-[11px] text-sumi/70">
                              謎 {course.stages.length} ／ 戦闘 {course.battles.length}
                              {courseErrors > 0 && <span className="ml-1 text-shu">⚠ {courseErrors}</span>}
                            </span>
                          </span>
                        </button>
                        <div className="flex flex-col">
                          <button
                            type="button"
                            className="text-xs text-sumi/60 hover:text-ink disabled:opacity-30"
                            disabled={idx === 0}
                            onClick={() => moveCourse(course.id, -1)}
                            aria-label="上へ"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            className="text-xs text-sumi/60 hover:text-ink disabled:opacity-30"
                            disabled={idx === festival.courses.length - 1}
                            onClick={() => moveCourse(course.id, 1)}
                            aria-label="下へ"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* コース編集 */}
            <section className="min-w-0">
              {selectedCourse ? (
                <CourseEditor key={selectedCourse.id} course={selectedCourse} />
              ) : (
                <div className="rounded-xl border border-dashed border-fuji/30 bg-white/60 p-10 text-center text-sm text-sumi/70">
                  左の一覧からコースを選ぶか、「追加」で新しいコースを作成してください
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function EditorPage() {
  return (
    <EditorGate>
      <EditorProvider>
        <EditorShell />
      </EditorProvider>
    </EditorGate>
  );
}
