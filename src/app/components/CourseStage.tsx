import { useEffect, useState, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router";
import { MapPin, Lightbulb, CheckCircle2, XCircle, ArrowRight, Home, CheckSquare, Square, BookOpen, Swords } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Progress } from "./ui/progress";
import JpScene from "./jp/JpScene";
import { getCourseById } from "../data/festival-store";
import { normalizeAnswer, grantCourseClear } from "../data/progress";
import { useBgm } from "../context/BgmContext";
import { fireCorrectEffect } from "../utils/confetti";
import { COURSE_PALETTES } from "../theme/palette";

type Phase = "answer" | "explanation" | "next";

export default function CourseStage() {
  const { courseId, stageId } = useParams<{ courseId: string; stageId: string }>();
  const navigate = useNavigate();
  const course = getCourseById(courseId || "");
  const currentStageId = parseInt(stageId || "1", 10);
  const stage = course?.stages.find((s) => s.id === currentStageId);
  const { switchTrack } = useBgm();

  const [phase, setPhase] = useState<Phase>("answer");
  const [userAnswer, setUserAnswer] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [checkedOptions, setCheckedOptions] = useState<Set<number>>(new Set());
  const [checkboxSubmitted, setCheckboxSubmitted] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [multiInputs, setMultiInputs] = useState<string[]>([]);

  useEffect(() => {
    switchTrack(stage?.bgm || "field");
  }, [switchTrack, stage]);

  useEffect(() => {
    setPhase("answer");
    setUserAnswer("");
    setShowHint(false);
    setFeedback(null);
    setCheckedOptions(new Set());
    setCheckboxSubmitted(false);
    setSelectedOption(null);
    setMultiInputs(stage?.multiAnswers ? stage.multiAnswers.map(() => "") : []);
  }, [currentStageId, courseId, stage]);

  if (!course || !stage) {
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
  const total = course.stages.length;
  const isLast = currentStageId >= total;
  const battleAfter = course.battles.find((b) => b.afterStageId === currentStageId);
  const progressPercentage = (currentStageId / total) * 100;

  const goNext = () => {
    if (battleAfter) {
      navigate(`/course/${course.id}/battle/${battleAfter.id}`);
      return;
    }
    const next = course.stages.find((s) => s.id === currentStageId + 1);
    if (next) {
      navigate(`/course/${course.id}/stage/${next.id}`);
    } else {
      grantCourseClear(course.id);
      navigate(`/course/${course.id}/complete`);
    }
  };

  /** 正解後の遷移（解説 → 次の目的地 → 次へ） */
  const advanceAfterCorrect = () => {
    if (stage.explanation) {
      setPhase("explanation");
      return;
    }
    if (stage.skipNextLocationScreen) {
      goNext();
      return;
    }
    setPhase("next");
  };

  const markCorrect = () => {
    setFeedback("correct");
    fireCorrectEffect();
    advanceAfterCorrect();
  };

  const markIncorrect = (reset?: () => void) => {
    setFeedback("incorrect");
    window.setTimeout(() => {
      setFeedback(null);
      reset?.();
    }, 1800);
  };

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    const given = normalizeAnswer(userAnswer);
    if (!given) return;
    const accepted = [stage.answer, ...(stage.alternateAnswers ?? [])]
      .map((a) => normalizeAnswer(a))
      .filter(Boolean);
    if (accepted.includes(given)) markCorrect();
    else markIncorrect();
  };

  const handleSelectOption = (index: number) => {
    if (feedback === "correct") return;
    setSelectedOption(index);
    if (index === stage.correctIndex) markCorrect();
    else markIncorrect(() => setSelectedOption(null));
  };

  const handleToggleCheckbox = (index: number) => {
    if (checkboxSubmitted) return;
    setCheckedOptions((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleSubmitCheckbox = () => {
    if (checkboxSubmitted) return;
    setCheckboxSubmitted(true);
    const correctSet = new Set(stage.correctIndices ?? []);
    const ok = checkedOptions.size === correctSet.size && [...checkedOptions].every((i) => correctSet.has(i));
    if (ok) markCorrect();
    else
      markIncorrect(() => {
        setCheckedOptions(new Set());
        setCheckboxSubmitted(false);
      });
  };

  const handleMultiSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!stage.multiAnswers) return;
    const ok = stage.multiAnswers.every((accepted, i) => {
      const given = normalizeAnswer(multiInputs[i] || "");
      return accepted.some((a) => normalizeAnswer(a) === given);
    });
    if (ok) markCorrect();
    else markIncorrect();
  };

  const correctAnswerText =
    stage.type === "checkbox"
      ? (stage.correctIndices ?? []).map((i) => stage.options?.[i]).filter(Boolean).join(" / ")
      : stage.type === "select"
      ? stage.options?.[stage.correctIndex ?? 0] ?? ""
      : stage.type === "multi-input"
      ? (stage.multiAnswers ?? []).map((a) => a[0]).join(" / ")
      : stage.answer;

  const nextButtonLabel = battleAfter ? "試練へ挑む" : isLast ? "道を踏破する" : "次の目的地へ";

  return (
    <JpScene variant="washi" wisteria>
      <div key={`${course.id}-${stage.id}`} className="mx-auto max-w-2xl space-y-5 px-4 pb-10 pt-12">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={() => navigate("/select")} className="border-fuji/30 bg-white/80 text-fuji-deep">
            <Home className="mr-2 h-4 w-4" />
            道を選ぶ
          </Button>
          <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${palette.badge}`}>
            {currentStageId} / {total}
          </span>
        </div>

        <div className="text-center">
          <h2 className={`font-mincho text-xl font-bold ${palette.text}`}>
            {course.icon} {course.name}
          </h2>
          {course.area && <p className="text-xs text-sumi">{course.area}</p>}
        </div>

        <div className="space-y-1">
          <Progress value={progressPercentage} className="h-2.5 bg-washi-dark [&>div]:bg-fuji" />
          <p className="text-right text-xs text-sumi">第{currentStageId}の謎 ／ 全{total}問</p>
        </div>

        {/* メインカード */}
        <div className="jp-frame overflow-hidden rounded-xl bg-white/90">
          <div className={`border-b px-6 py-5 ${palette.headerBg} ${palette.border}`}>
            <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-sumi">
              <MapPin className="h-5 w-5" />
              現在地
            </div>
            <h1 className="font-mincho text-2xl md:text-3xl font-bold text-ink">{stage.location || "—"}</h1>
          </div>

          <div className="space-y-6 px-5 py-6 md:px-6">
            {phase === "answer" && (
              <>
                {/* 謎 */}
                <div className="rounded-lg border-2 border-kin/40 bg-kin-light/60 p-5">
                  <h3 className="mb-3 font-mincho text-lg font-bold text-kin-deep">📜 謎</h3>
                  <p className="whitespace-pre-line text-lg leading-relaxed text-ink">{stage.riddle}</p>
                  {stage.riddleImage && (
                    <div className="mt-4 flex justify-center">
                      <img src={stage.riddleImage} alt="謎の画像" className="max-h-80 max-w-full rounded-lg border-2 border-kin/40 shadow-md" />
                    </div>
                  )}
                </div>

                {/* ヒント */}
                {stage.hint && (
                  <div>
                    {!showHint ? (
                      <Button variant="outline" className="w-full border-fuji/30 bg-white text-fuji-deep hover:bg-fuji-light" onClick={() => setShowHint(true)}>
                        <Lightbulb className="mr-2 h-4 w-4" />
                        ヒントを見る
                      </Button>
                    ) : (
                      <div className="rounded-lg border border-kin/50 bg-kin-light p-4">
                        <div className="flex items-start gap-2">
                          <Lightbulb className="mt-0.5 h-5 w-5 flex-shrink-0 text-kin-deep" />
                          <div>
                            <h4 className="mb-1 font-semibold text-kin-deep">ヒント</h4>
                            <p className="whitespace-pre-line text-ink">{stage.hint}</p>
                            {stage.hintUrl && (
                              <a href={stage.hintUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-ryu underline">
                                📎 ヒントのリンクを開く
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 回答: 文字入力 */}
                {(!stage.type || stage.type === "text") && (
                  <form onSubmit={handleTextSubmit} className="space-y-3">
                    <label className="block text-sm font-semibold text-ink">答えを入力</label>
                    <Input
                      type="text"
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      placeholder="答えを入力…"
                      className="h-12 border-fuji/30 bg-white text-lg md:text-lg"
                      autoFocus
                    />
                    <Button type="submit" disabled={!userAnswer.trim() || feedback === "correct"} className={`h-12 w-full font-mincho text-lg tracking-wider ${palette.button}`}>
                      回答する
                    </Button>
                  </form>
                )}

                {/* 回答: 選択式 */}
                {stage.type === "select" && stage.options && (
                  <div className="space-y-3">
                    {stage.options.map((option, index) => {
                      const isSelected = selectedOption === index;
                      let cls = "w-full h-auto py-4 text-lg justify-start text-left whitespace-normal break-words disabled:opacity-100 border-fuji/30 bg-white";
                      if (isSelected && feedback === "correct") cls += " bg-take text-washi border-take hover:bg-take";
                      else if (isSelected && feedback === "incorrect") cls += " bg-shu text-washi border-shu hover:bg-shu";
                      return (
                        <Button key={index} variant="outline" className={cls} disabled={feedback === "correct"} onClick={() => handleSelectOption(index)}>
                          <span className="mr-3 font-bold">{String.fromCharCode(65 + index)}.</span>
                          {option}
                        </Button>
                      );
                    })}
                  </div>
                )}

                {/* 回答: 複数選択 */}
                {stage.type === "checkbox" && stage.options && (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-ink">正しいものをすべて選んでください</p>
                    {stage.options.map((option, index) => {
                      const isChecked = checkedOptions.has(index);
                      const isCorrectOption = (stage.correctIndices ?? []).includes(index);
                      let cls = "w-full h-auto py-4 text-lg justify-start text-left whitespace-normal break-words disabled:opacity-100";
                      if (checkboxSubmitted) {
                        if (isChecked && isCorrectOption) cls += " bg-take text-washi border-take hover:bg-take";
                        else if (isChecked && !isCorrectOption) cls += " bg-shu text-washi border-shu hover:bg-shu";
                      } else if (isChecked) {
                        cls += ` ${palette.button}`;
                      } else {
                        cls += " border-fuji/30 bg-white";
                      }
                      return (
                        <Button key={index} variant={isChecked && !checkboxSubmitted ? "default" : "outline"} className={cls} disabled={checkboxSubmitted} onClick={() => handleToggleCheckbox(index)}>
                          {isChecked ? <CheckSquare className="mr-3 h-5 w-5 flex-shrink-0" /> : <Square className="mr-3 h-5 w-5 flex-shrink-0" />}
                          {option}
                        </Button>
                      );
                    })}
                    {!checkboxSubmitted && (
                      <Button onClick={handleSubmitCheckbox} disabled={checkedOptions.size === 0} className={`mt-2 h-12 w-full font-mincho text-lg tracking-wider ${palette.button}`}>
                        回答する
                      </Button>
                    )}
                  </div>
                )}

                {/* 回答: 複数入力 */}
                {stage.type === "multi-input" && stage.multiAnswers && (
                  <form onSubmit={handleMultiSubmit} className="space-y-4">
                    {stage.multiAnswers.map((_, index) => (
                      <div key={index}>
                        <label className="mb-1.5 block text-sm font-semibold text-ink">
                          {stage.inputLabels?.[index] || `答え ${index + 1}`}
                        </label>
                        <Input
                          type="text"
                          value={multiInputs[index] || ""}
                          onChange={(e) => {
                            const next = [...multiInputs];
                            next[index] = e.target.value;
                            setMultiInputs(next);
                          }}
                          placeholder="答えを入力…"
                          className="h-12 border-fuji/30 bg-white text-lg md:text-lg"
                          autoFocus={index === 0}
                        />
                      </div>
                    ))}
                    <Button type="submit" disabled={multiInputs.some((v) => !v.trim()) || feedback === "correct"} className={`h-12 w-full font-mincho text-lg tracking-wider ${palette.button}`}>
                      回答する
                    </Button>
                  </form>
                )}

                {feedback === "incorrect" && (
                  <div className="flex items-center gap-2 rounded-md border border-shu/40 bg-shu-light p-3 text-shu-deep">
                    <XCircle className="h-5 w-5" />
                    <span className="font-semibold">残念、答えが違うようだ。もう一度考えてみよう。</span>
                  </div>
                )}
                {feedback === "correct" && (
                  <div className="flex items-center gap-2 rounded-md border border-take/40 bg-take-light p-3 text-take-deep">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-semibold">正解！</span>
                  </div>
                )}
              </>
            )}

            {/* 解説 */}
            {phase === "explanation" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-md border border-take/40 bg-take-light p-3 text-take-deep">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-semibold">正解！見事な推理だ。</span>
                </div>
                <div className="rounded-lg border-2 border-kin/40 bg-kin-light/60 p-4">
                  <h4 className="mb-1 text-sm font-bold text-kin-deep">正解</h4>
                  <p className="text-lg font-bold text-ink">{correctAnswerText}</p>
                </div>
                <div className="rounded-lg border-2 border-take/40 bg-take-light/60 p-5">
                  <div className="flex items-start gap-3">
                    <BookOpen className="mt-0.5 h-6 w-6 flex-shrink-0 text-take-deep" />
                    <div>
                      <h4 className="mb-2 font-mincho font-bold text-take-deep">解説</h4>
                      <p className="whitespace-pre-line leading-relaxed text-ink">{stage.explanation}</p>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    if (stage.skipNextLocationScreen) goNext();
                    else setPhase("next");
                  }}
                  className={`h-12 w-full font-mincho text-lg tracking-wider ${palette.button}`}
                >
                  次へ進む
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
            )}

            {/* 次の目的地 */}
            {phase === "next" && (
              <div className="space-y-5">
                {stage.nextLocationHint ? (
                  <div className="rounded-2xl border-4 border-fuji/40 bg-gradient-to-br from-fuji-light to-white p-8 text-center shadow-lg">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-fuji shadow-lg">
                      <MapPin className="h-9 w-9 text-washi" />
                    </div>
                    <h4 className="font-mincho text-2xl md:text-3xl font-bold text-fuji-deep">次の目的地</h4>
                    <p className="mt-4 whitespace-pre-line text-lg md:text-xl font-semibold leading-relaxed text-ink">{stage.nextLocationHint}</p>
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-take/40 bg-take-light/60 p-6 text-center">
                    <p className="font-mincho text-xl font-bold text-take-deep">
                      {battleAfter ? "行く手を阻む気配がする…" : isLast ? "この道の謎はすべて解けた！" : "次の謎へ進もう"}
                    </p>
                  </div>
                )}

                {stage.nextLocationDetail && (
                  <div className="rounded-xl border-2 border-ryu/30 bg-ryu-light/70 p-5">
                    <h5 className="mb-2 flex items-center gap-2 font-mincho text-lg font-bold text-ryu-deep">
                      <Lightbulb className="h-5 w-5" />
                      {stage.nextLocationDetail.title}
                    </h5>
                    <p className="whitespace-pre-line leading-relaxed text-ink">{stage.nextLocationDetail.body}</p>
                  </div>
                )}

                <Button onClick={goNext} className={`h-14 w-full font-mincho text-lg tracking-wider ${battleAfter ? "bg-shu hover:bg-shu-deep text-washi" : palette.button}`}>
                  {battleAfter ? <Swords className="mr-2 h-5 w-5" /> : null}
                  {nextButtonLabel}
                  {!battleAfter && <ArrowRight className="ml-2 h-5 w-5" />}
                </Button>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-sumi">掲示物や案内をよく見て、謎を解き明かそう</p>
      </div>
    </JpScene>
  );
}
