import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Trophy, Star, Home, RotateCcw, Gift } from "lucide-react";
import { Button } from "./ui/button";
import JpScene from "./jp/JpScene";
import { DragonSilhouette } from "./jp/motifs";
import { useFestival } from "../context/FestivalContext";
import { isAllCoursesCleared, resetProgress, loadParticipantAccount } from "../data/progress";
import { useBgm } from "../context/BgmContext";
import { COURSE_PALETTES } from "../theme/palette";

export default function AllComplete() {
  const navigate = useNavigate();
  const { festival } = useFestival();
  const courseIds = useMemo(() => festival.courses.map((c) => c.id), [festival]);
  const [currentTime] = useState(new Date().toLocaleString("ja-JP"));
  const { switchTrack, currentTrack } = useBgm();
  const account = loadParticipantAccount();

  useEffect(() => {
    if (currentTrack !== "victory") switchTrack("victory");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isAllCoursesCleared(courseIds)) {
      navigate("/select");
      return;
    }
    const preventContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };
    document.addEventListener("contextmenu", preventContextMenu);
    return () => document.removeEventListener("contextmenu", preventContextMenu);
  }, [navigate, courseIds]);

  const handleReset = () => {
    if (window.confirm("進行状況をリセットして、最初からやり直しますか？")) {
      resetProgress();
      navigate("/");
    }
  };

  return (
    <JpScene variant="victory" petals center>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {[...Array(30)].map((_, i) => (
          <span
            key={i}
            className="absolute opacity-90"
            style={{
              left: `${(i * 37) % 100}%`,
              top: "-10%",
              fontSize: `${22 + ((i * 7) % 22)}px`,
              animation: `fall ${3.5 + ((i * 11) % 30) / 10}s linear ${((i * 17) % 40) / 10}s infinite`,
            }}
          >
            {["🎉", "🎊", "⭐", "🌸", "✨", "🏆", "🐉"][i % 7]}
          </span>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-2xl space-y-6 px-4 py-12">
        <div className="text-center space-y-3">
          <DragonSilhouette className="mx-auto w-64 text-kin-deep/80 float-slow" />
          <h1 className="font-brush text-5xl md:text-6xl text-kin-deep tracking-widest">完全踏破</h1>
          <div className="flex justify-center gap-2">
            {[0, 1, 2].map((i) => (
              <Star key={i} className="h-9 w-9 fill-kin text-kin animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border-4 border-kin bg-white/95 shadow-2xl">
          <div className="border-b border-kin/30 bg-gradient-to-r from-kin-light via-washi to-fuji-light px-6 py-5 text-center">
            <h2 className="font-mincho text-2xl font-bold text-ink">🎊 すべての道を踏破！ 🎊</h2>
            <p className="mt-1 text-sumi">{festival.title}</p>
          </div>
          <div className="space-y-5 px-6 py-6">
            <div className="rounded-lg border-2 border-kin/40 bg-kin-light/60 p-5 text-center">
              <p className="font-mincho text-lg font-semibold leading-relaxed text-ink">
                {festival.courses.length}つの道の謎をすべて解き明かし、<br />
                龍の秘宝にたどり着いた！
              </p>
            </div>

            <div className="rounded-lg border-2 border-fuji/20 bg-white p-4">
              <h3 className="mb-3 text-center font-mincho font-bold text-ink">✅ 踏破した道</h3>
              <div className="grid grid-cols-2 gap-2">
                {festival.courses.map((course) => {
                  const p = COURSE_PALETTES[course.color];
                  return (
                    <div key={course.id} className={`rounded-lg border px-3 py-2 text-center ${p.softBg} ${p.border}`}>
                      <div className="text-2xl">{course.icon}</div>
                      <div className={`text-xs font-semibold ${p.text}`}>{course.name}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border-2 border-shu/30 bg-gradient-to-r from-shu-light to-kin-light p-5 shadow">
              <div className="flex items-start gap-3">
                <Gift className="mt-1 h-7 w-7 flex-shrink-0 text-shu-deep" />
                <div className="min-w-0">
                  <h3 className="mb-1 font-mincho text-xl font-bold text-shu-deep">景品を受け取ろう</h3>
                  <p className="whitespace-pre-line font-semibold text-ink">
                    {festival.allClearMessage || "受付でこの画面を提示して景品を受け取ってください"}
                  </p>
                  <div className="mt-3 rounded bg-white/70 p-3 text-sm text-sumi">
                    <p className="font-mono">達成日時: {currentTime}</p>
                    {account && (
                      <p className="font-mono">
                        {account.name} ／ {account.participantId}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border-2 border-shu/30 bg-shu-light p-3 text-center text-sm font-bold text-shu-deep">
              ⚠️ スクリーンショットは無効です。必ず実際の画面を提示してください
            </div>

            <div className="space-y-3">
              <Button onClick={() => navigate("/")} className="h-12 w-full bg-gradient-to-r from-kin to-kin-deep font-mincho text-lg tracking-wider text-washi">
                <Home className="mr-2 h-5 w-5" />
                ホームに戻る
              </Button>
              <Button onClick={handleReset} variant="outline" className="h-12 w-full">
                <RotateCcw className="mr-2 h-5 w-5" />
                最初から挑戦し直す
              </Button>
            </div>
          </div>
        </div>

        <p className="text-center font-mincho text-lg font-bold text-fuji-deep">🐉 藤龍祭へようこそ 🐉</p>
      </div>
    </JpScene>
  );
}
