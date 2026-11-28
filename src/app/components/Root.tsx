import { Outlet, useLocation } from "react-router";
import { useEffect } from "react";
import ScrollToTop from "./ScrollToTop";
import { Button } from "./ui/button";
import { Music, Pencil, X, RefreshCw } from "lucide-react";
import { useBgm, BGM_AVAILABLE } from "../context/BgmContext";
import { useFestival } from "../context/FestivalContext";
import { saveGameProgress } from "../data/progress";
import { stopPreview } from "../data/festival-store";

const NO_SAVE_PATHS = new Set(["/", "/select", "/all-complete"]);

/** 途中保存の対象か（クリア画面は保存しない: 再開先がクリア画面になるのを防ぐ） */
const shouldSaveProgress = (pathname: string): boolean =>
  !NO_SAVE_PATHS.has(pathname) && !/\/complete\/?$/.test(pathname);

/** 作成画面へ戻る。テストプレイ用に開いたタブなら閉じる */
const backToEditor = () => {
  if (window.opener) {
    window.close();
  }
  window.location.href = "/editor";
};

export default function Root() {
  const { isPlaying, toggleBgm } = useBgm();
  const { source, reload, loading } = useFestival();
  const location = useLocation();

  // 画面遷移のたびに途中保存
  useEffect(() => {
    if (shouldSaveProgress(location.pathname)) {
      saveGameProgress(location.pathname);
    }
  }, [location.pathname]);

  return (
    <div className="relative min-h-screen bg-washi">
      <ScrollToTop />

      {/* プレビュー中バナー */}
      {source === "preview" && (
        <div className="sticky top-0 z-50 flex items-center justify-between gap-2 bg-kin-deep px-3 py-2 text-xs text-washi shadow">
          <span className="font-semibold leading-tight">🔍 テストプレイ中（下書きの内容を表示しています）</span>
          <div className="flex flex-shrink-0 items-center gap-1 whitespace-nowrap">
            <button
              type="button"
              onClick={backToEditor}
              className="inline-flex items-center gap-1 rounded bg-washi/15 px-2 py-1 hover:bg-washi/25"
            >
              <Pencil className="h-3 w-3" />
              作成画面
            </button>
            <button
              type="button"
              onClick={() => {
                stopPreview();
                window.location.href = "/";
              }}
              className="inline-flex items-center gap-1 rounded bg-washi/15 px-2 py-1 hover:bg-washi/25"
            >
              <X className="h-3 w-3" />
              終了
            </button>
          </div>
        </div>
      )}

      {/* 公開データを取得できなかったときの案内 */}
      {(source === "builtin" || source === "cache") && (
        <div className="sticky top-0 z-50 flex items-center justify-between gap-2 bg-sumi-deep/90 px-3 py-2 text-xs text-washi shadow">
          <span className="leading-tight">
            {source === "cache"
              ? "📶 通信できないため、前回取得した内容を表示しています"
              : "📶 公開データを取得できないため、サンプルを表示しています"}
          </span>
          <button
            type="button"
            onClick={() => void reload()}
            disabled={loading}
            className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded bg-washi/15 px-2 py-1 hover:bg-washi/25 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            再読み込み
          </button>
        </div>
      )}

      <Outlet />

      {/* BGM コントロール（音源を用意するまで非表示） */}
      {BGM_AVAILABLE && (
        <div className="w-full pt-2 pb-6 text-center space-y-1 bg-washi">
          <p className="text-xs text-sumi/60">♪ 音を添えて巡る</p>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleBgm}
            className="text-xs h-8 px-3 border-fuji/30 text-fuji-deep hover:bg-fuji-light"
          >
            <Music className="w-3 h-3 mr-1" />
            {isPlaying ? "BGM停止" : "BGM再生"}
          </Button>
        </div>
      )}
    </div>
  );
}
