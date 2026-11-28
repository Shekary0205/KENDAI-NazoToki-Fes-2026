import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Home, CheckCircle2, PlayCircle, Lock, KeyRound, Trophy } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import JpScene from "./jp/JpScene";
import JpHeading from "./jp/JpHeading";
import { useFestival } from "../context/FestivalContext";
import { useBgm } from "../context/BgmContext";
import type { CourseData } from "../data/festival-types";
import {
  getClearedCourses,
  isAllCoursesCleared,
  loadGameProgress,
  isCourseUnlocked,
  unlockCourse,
  saveParticipantAccount,
  setClearedCoursesLocally,
  loadParticipantAccount,
} from "../data/progress";
import { verifyAccountLogin, fetchClearedCoursesFromServer } from "../utils/supabase";
import { COURSE_PALETTES } from "../theme/palette";

export default function CourseSelect() {
  const navigate = useNavigate();
  const { festival } = useFestival();
  const { switchTrack } = useBgm();
  const courseIds = useMemo(() => festival.courses.map((c) => c.id), [festival]);

  const [clearedIds, setClearedIds] = useState<string[]>([]);
  const [allCleared, setAllCleared] = useState(false);
  const [passwordCourse, setPasswordCourse] = useState<CourseData | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // 引き継ぎモーダル
  const [showRestore, setShowRestore] = useState(false);
  const [restoreCode, setRestoreCode] = useState("");
  const [restoreName, setRestoreName] = useState("");
  const [restoreSubmitting, setRestoreSubmitting] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  useEffect(() => {
    switchTrack("gym");
  }, [switchTrack]);

  // Esc でモーダルを閉じる
  useEffect(() => {
    if (!showRestore && !passwordCourse) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowRestore(false);
        setPasswordCourse(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showRestore, passwordCourse]);

  useEffect(() => {
    const update = () => {
      setClearedIds(getClearedCourses());
      setAllCleared(isAllCoursesCleared(courseIds));
    };
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, [courseIds]);

  const account = loadParticipantAccount();

  // 途中保存（現在のデータに存在するコースのみ有効）
  const saved = useMemo(() => {
    const p = loadGameProgress();
    if (!p) return null;
    const m = p.currentPath.match(/^\/course\/([^/]+)\//);
    if (!m || !courseIds.includes(m[1])) return null;
    return p;
  }, [courseIds, refreshKey]);

  const handleCourseClick = (course: CourseData) => {
    if (course.unlockPassword && !isCourseUnlocked(course.id)) {
      setPasswordCourse(course);
      setPasswordInput("");
      setPasswordError(false);
      return;
    }
    navigate(`/course/${course.id}/stage/1`);
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!passwordCourse) return;
    if (passwordInput.trim() === passwordCourse.unlockPassword) {
      unlockCourse(passwordCourse.id);
      const c = passwordCourse;
      setPasswordCourse(null);
      setRefreshKey((k) => k + 1);
      navigate(`/course/${c.id}/stage/1`);
    } else {
      setPasswordError(true);
      window.setTimeout(() => setPasswordError(false), 2000);
    }
  };

  const handleRestoreSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cd = restoreCode.trim().toUpperCase();
    const nm = restoreName.trim();
    if (!cd || !nm || restoreSubmitting) return;
    setRestoreSubmitting(true);
    setRestoreError(null);
    const result = await verifyAccountLogin(cd, nm);
    if (result === "error") {
      setRestoreSubmitting(false);
      setRestoreError("サーバーに接続できませんでした。電波の良い場所でもう一度お試しください。");
      return;
    }
    if (result === "not-found") {
      setRestoreSubmitting(false);
      setRestoreError("該当する参加者が見つかりません。コードとニックネームを確認してください。");
      return;
    }
    const cleared = await fetchClearedCoursesFromServer(cd);
    if (cleared === null) {
      setRestoreSubmitting(false);
      setRestoreError("進行状況を取得できませんでした。もう一度お試しください。");
      return;
    }
    saveParticipantAccount(cd, nm);
    setClearedCoursesLocally(cleared);
    window.location.reload();
  };

  return (
    <JpScene variant="washi" wisteria bamboo>
      <div className="mx-auto max-w-4xl space-y-6 px-4 pb-10 pt-14">
        {/* ヘッダー */}
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="border-fuji/30 bg-white/80 text-fuji-deep">
            <Home className="mr-2 h-4 w-4" />
            ホーム
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setRestoreCode(""); setRestoreName(""); setRestoreError(null); setShowRestore(true); }}
              className="border-take/40 bg-white/80 text-take-deep hover:bg-take-light"
            >
              <KeyRound className="mr-2 h-4 w-4" />
              引き継ぎ
            </Button>
            <span className="rounded-full border border-fuji/30 bg-white/80 px-3 py-1.5 text-sm font-semibold text-fuji-deep">
              {clearedIds.filter((id) => courseIds.includes(id)).length} / {festival.courses.length} 踏破
            </span>
          </div>
        </div>

        <JpHeading size="lg" kicker={festival.title}>道を選ぶ</JpHeading>
        <p className="text-center text-sm text-sumi">好きな道から謎解きを始めよう。順番は自由。</p>

        {/* 続きから */}
        {saved && (
          <div className="jp-frame rounded-xl bg-white/90 p-5 text-center space-y-3">
            <div className="text-3xl">📌</div>
            <h2 className="font-mincho text-lg font-bold text-ink">途中の旅があります</h2>
            <p className="text-xs text-sumi">前回の保存: {saved.savedAt}</p>
            <Button onClick={() => navigate(saved.currentPath)} className="bg-gradient-to-r from-kin to-kin-deep text-washi">
              <PlayCircle className="mr-2 h-5 w-5" />
              続きから再開
            </Button>
          </div>
        )}

        {/* 全踏破 */}
        {allCleared && (
          <div className="rounded-xl border-2 border-kin bg-gradient-to-r from-kin-light to-washi p-5 text-center space-y-3 shadow">
            <div className="text-4xl">🐉</div>
            <h2 className="font-mincho text-xl font-bold text-kin-deep">すべての道を踏破しました！</h2>
            {festival.allClearMessage && <p className="whitespace-pre-line text-sm text-ink">{festival.allClearMessage}</p>}
            <Button onClick={() => navigate("/all-complete")} className="bg-gradient-to-r from-kin to-kin-deep text-washi">
              <Trophy className="mr-2 h-5 w-5" />
              景品受け取り画面へ
            </Button>
          </div>
        )}

        {/* コース一覧 */}
        <div className="grid gap-4 md:grid-cols-2" key={refreshKey}>
          {festival.courses.map((course) => {
            const palette = COURSE_PALETTES[course.color];
            const cleared = clearedIds.includes(course.id);
            const locked = !!course.unlockPassword && !isCourseUnlocked(course.id);
            return (
              <div
                key={course.id}
                onClick={() => handleCourseClick(course)}
                className={`cursor-pointer overflow-hidden rounded-xl border-2 bg-white/90 shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                  cleared ? "border-take" : palette.border
                }`}
              >
                <div className={`relative border-b px-5 py-4 ${palette.headerBg} ${palette.border}`}>
                  {cleared && (
                    <CheckCircle2 className="absolute right-4 top-4 h-8 w-8 fill-take-light text-take" />
                  )}
                  {locked && !cleared && (
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-sumi-deep/80 px-2 py-0.5 text-[11px] text-washi">
                      <Lock className="h-3 w-3" />
                      合言葉
                    </span>
                  )}
                  <div className="flex items-center gap-3 pr-14">
                    <span className="text-4xl leading-none">{course.icon}</span>
                    <div className="min-w-0">
                      <h3 className={`font-mincho text-xl font-bold ${palette.text}`}>{course.name}</h3>
                      {course.area && <p className="text-sm text-sumi">{course.area}</p>}
                    </div>
                  </div>
                </div>
                <div className="space-y-3 px-5 py-4">
                  {course.description && <p className="text-sm text-sumi">{course.description}</p>}
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${palette.badge}`}>
                      {course.stages.length}つの謎
                      {course.battles.length > 0 && ` ／ 戦闘 ${course.battles.length}`}
                    </span>
                    {cleared && <span className="text-xs font-semibold text-take-deep">踏破済み ✓</span>}
                  </div>
                  <Button
                    className={`w-full font-mincho tracking-wider ${cleared ? "" : palette.button}`}
                    variant={cleared ? "outline" : "default"}
                    onClick={(e) => { e.stopPropagation(); handleCourseClick(course); }}
                  >
                    {cleared ? "もう一度歩む" : locked ? "合言葉を入れて進む" : "この道を進む"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {festival.courses.length === 0 && (
          <p className="text-center text-sm text-sumi">道はまだ公開されていません</p>
        )}

        {/* 案内 */}
        {(festival.prizeInfo || festival.rules.length > 0) && (
          <div className="rounded-xl border border-fuji/20 bg-white/70 p-5">
            <h3 className="mb-2 font-mincho font-bold text-fuji-deep">💡 案内</h3>
            <ul className="space-y-1 text-sm text-ink">
              {festival.prizeInfo && <li>• {festival.prizeInfo}</li>}
              {festival.rules.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
        )}

        {account && (
          <p className="text-center text-xs text-sumi/70">
            {account.name} さん ／ 引き継ぎコード <span className="font-mono font-semibold tracking-wider">{account.participantId}</span>
          </p>
        )}
      </div>

      {/* 引き継ぎモーダル */}
      {showRestore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowRestore(false)}>
          <div role="dialog" aria-modal="true" aria-label="引き継ぎ" className="w-full max-w-sm rounded-xl border-2 border-take/40 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-take/20 bg-take-light px-5 py-4">
              <h2 className="flex items-center gap-2 font-mincho text-lg font-bold text-take-deep">
                <KeyRound className="h-5 w-5" />
                引き継ぎ
              </h2>
              <p className="mt-1 text-xs text-sumi">別の端末で登録した進行状況を呼び出します。現在の端末の記録は上書きされます。</p>
            </div>
            <form onSubmit={handleRestoreSubmit} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-ink">引き継ぎコード</label>
                <Input
                  type="text"
                  value={restoreCode}
                  onChange={(e) => { setRestoreCode(e.target.value); setRestoreError(null); }}
                  placeholder="例: AB3D-K7QW"
                  className="h-12 font-mono uppercase tracking-widest md:text-base"
                  autoCapitalize="characters"
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-ink">ニックネーム</label>
                <Input
                  type="text"
                  value={restoreName}
                  onChange={(e) => { setRestoreName(e.target.value); setRestoreError(null); }}
                  placeholder="登録時と同じニックネーム"
                  className="h-12"
                />
              </div>
              {restoreError && (
                <p className="rounded-md border border-shu/40 bg-shu-light p-3 text-sm font-semibold text-shu-deep">{restoreError}</p>
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowRestore(false)} disabled={restoreSubmitting}>
                  キャンセル
                </Button>
                <Button type="submit" className="flex-1 bg-gradient-to-r from-take to-take-deep text-washi" disabled={!restoreCode.trim() || !restoreName.trim() || restoreSubmitting}>
                  {restoreSubmitting ? "確認中…" : "呼び出す"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 合言葉モーダル */}
      {passwordCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setPasswordCourse(null)}>
          <div role="dialog" aria-modal="true" aria-label="合言葉を入力" className="w-full max-w-sm rounded-xl border-2 border-fuji/40 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-fuji/20 bg-fuji-light px-5 py-4">
              <h2 className="flex items-center gap-2 font-mincho text-lg font-bold text-fuji-deep">
                <Lock className="h-5 w-5" />
                合言葉を入力
              </h2>
              <p className="mt-1 text-xs text-sumi">{passwordCourse.name} に進むには合言葉が必要です</p>
            </div>
            <form onSubmit={handlePasswordSubmit} className="space-y-4 p-5">
              <Input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="合言葉"
                className="h-12 text-lg"
                autoFocus
              />
              {passwordError && <p className="text-sm font-semibold text-shu">合言葉が違います</p>}
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setPasswordCourse(null)}>
                  キャンセル
                </Button>
                <Button type="submit" className="flex-1 bg-fuji text-washi hover:bg-fuji-deep">
                  進む
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </JpScene>
  );
}
