import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { CheckCircle2, Home, ArrowRight, Trophy } from "lucide-react";
import { Button } from "./ui/button";
import JpScene from "./jp/JpScene";
import { getCourseById } from "../data/festival-store";
import { useFestival } from "../context/FestivalContext";
import {
  markCourseAsCleared,
  getClearedCourses,
  isAllCoursesCleared,
  consumeCourseClear,
  isCourseCleared,
  clearGameProgress,
} from "../data/progress";
import { useBgm } from "../context/BgmContext";
import { COURSE_PALETTES } from "../theme/palette";

export default function CourseComplete() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { festival } = useFestival();
  const course = getCourseById(courseId || "");
  const courseIds = useMemo(() => festival.courses.map((c) => c.id), [festival]);
  const [clearedCount, setClearedCount] = useState(0);
  const [allCleared, setAllCleared] = useState(false);
  const { switchTrack, currentTrack } = useBgm();

  useEffect(() => {
    if (currentTrack !== "victory") switchTrack("victory");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!courseId || !course) return;
    // 謎解き／戦闘を突破した直後（トークンあり）か、すでに踏破済みの場合のみクリア画面を表示する。
    // URL を直接開いただけではクリア扱いにしない。
    const earned = consumeCourseClear(courseId);
    if (!earned && !isCourseCleared(courseId)) {
      navigate(`/course/${courseId}/stage/1`, { replace: true });
      return;
    }
    if (earned) markCourseAsCleared(courseId);
    clearGameProgress();
    setClearedCount(getClearedCourses().filter((id) => courseIds.includes(id)).length);
    setAllCleared(isAllCoursesCleared(courseIds));
  }, [courseId, course, courseIds, navigate]);

  if (!course) {
    return (
      <JpScene variant="washi" center>
        <div className="jp-frame rounded-xl bg-white/90 p-8 text-center space-y-4">
          <h2 className="font-mincho text-xl font-bold text-ink">道が見つかりません</h2>
          <Button onClick={() => navigate("/select")} className="bg-fuji text-washi hover:bg-fuji-deep">
            道を選び直す
          </Button>
        </div>
      </JpScene>
    );
  }

  const palette = COURSE_PALETTES[course.color];
  const total = festival.courses.length;

  return (
    <JpScene variant="victory" petals center>
      {/* 舞い散る装飾 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {[...Array(18)].map((_, i) => (
          <span
            key={i}
            className="absolute opacity-80"
            style={{
              left: `${(i * 53) % 100}%`,
              top: "-10%",
              fontSize: `${18 + ((i * 7) % 18)}px`,
              animation: `fall ${3 + ((i * 11) % 30) / 10}s linear ${((i * 13) % 30) / 10}s infinite`,
            }}
          >
            {["🎉", "✨", "🌸", course.icon][i % 4]}
          </span>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-2xl space-y-6 px-4 py-12">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-take shadow-2xl animate-bounce">
            <CheckCircle2 className="h-14 w-14 text-washi" />
          </div>
          <h1 className="font-brush text-5xl md:text-6xl text-fuji-deep tracking-widest">踏破</h1>
          <p className="font-mincho text-lg text-ink">おめでとう！</p>
        </div>

        <div className="jp-frame overflow-hidden rounded-2xl bg-white/90">
          <div className={`border-b px-6 py-5 text-center ${palette.headerBg} ${palette.border}`}>
            <div className="text-4xl">{course.icon}</div>
            <h2 className={`mt-1 font-mincho text-2xl font-bold ${palette.text}`}>{course.name}</h2>
            {course.area && <p className="text-sm text-sumi">{course.area}</p>}
          </div>
          <div className="space-y-5 px-6 py-6">
            <div className="rounded-lg border-2 border-take/40 bg-take-light/60 p-5 text-center">
              <p className="whitespace-pre-line font-mincho text-lg leading-relaxed text-ink">
                {course.completionMessage || "すべての謎を見事に解き明かした！\nこの道の探索は完了です。"}
              </p>
            </div>

            <div className="rounded-lg border-2 border-ryu/30 bg-ryu-light/70 p-5">
              <div className="flex items-start gap-3">
                <Trophy className="mt-1 h-6 w-6 flex-shrink-0 text-ryu-deep" />
                <div className="flex-1">
                  <h3 className="mb-1 font-mincho font-bold text-ryu-deep">踏破状況</h3>
                  <p className="text-lg font-semibold text-ink">
                    {clearedCount} / {total} の道を踏破
                  </p>
                  {allCleared ? (
                    <p className="mt-2 whitespace-pre-line text-ink">
                      🐉 すべての道を踏破しました！
                      {festival.allClearMessage ? `\n${festival.allClearMessage}` : ""}
                    </p>
                  ) : (
                    <p className="mt-2 text-sumi">
                      {festival.prizeInfo ? festival.prizeInfo : "残りの道にも挑戦しよう！"}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {allCleared ? (
                <Button onClick={() => navigate("/all-complete")} className="h-12 w-full bg-gradient-to-r from-kin to-kin-deep font-mincho text-lg tracking-wider text-washi">
                  <Trophy className="mr-2 h-5 w-5" />
                  景品受け取り画面へ
                </Button>
              ) : (
                <Button onClick={() => navigate("/select")} className="h-12 w-full bg-gradient-to-r from-fuji to-fuji-deep font-mincho text-lg tracking-wider text-washi">
                  <ArrowRight className="mr-2 h-5 w-5" />
                  次の道へ
                </Button>
              )}
              <Button onClick={() => navigate("/")} variant="outline" className="h-12 w-full">
                <Home className="mr-2 h-5 w-5" />
                ホームに戻る
              </Button>
            </div>
          </div>
        </div>
      </div>
    </JpScene>
  );
}
