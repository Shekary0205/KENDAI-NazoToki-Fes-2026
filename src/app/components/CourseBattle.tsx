import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { Swords, Heart, Skull, Trophy, Home, RotateCcw, Zap, CheckSquare, Square, BookOpen, ArrowRight, MapPin } from "lucide-react";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import JpScene from "./jp/JpScene";
import EnemyAvatar from "./jp/EnemyAvatar";
import { getCourseById } from "../data/festival-store";
import { grantCourseClear } from "../data/progress";
import type { BattleQuestion } from "../data/festival-types";
import { useBgm } from "../context/BgmContext";
import { fireCorrectEffect } from "../utils/confetti";
import { COURSE_PALETTES } from "../theme/palette";

const shuffleArray = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/** 選択肢をシャッフルし、正解インデックスを追従させる */
const shuffleQuestionOptions = (q: BattleQuestion): BattleQuestion => {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const oldToNew = new Map<number, number>();
  order.forEach((oldIdx, newIdx) => oldToNew.set(oldIdx, newIdx));
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    correctIndex: q.correctIndex !== undefined ? oldToNew.get(q.correctIndex) ?? q.correctIndex : undefined,
    correctIndices: q.correctIndices?.map((i) => oldToNew.get(i) ?? i),
  };
};

type BattleState = "intro" | "question" | "correct" | "incorrect" | "explanation" | "victory" | "defeat";

export default function CourseBattle() {
  const { courseId, battleId } = useParams<{ courseId: string; battleId: string }>();
  const navigate = useNavigate();
  const course = getCourseById(courseId || "");
  const battle = course?.battles.find((b) => b.id === parseInt(battleId || "0", 10));
  const { switchTrack } = useBgm();

  const [battleState, setBattleState] = useState<BattleState>("intro");
  const [queue, setQueue] = useState<BattleQuestion[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  // 正解数・不正解数は setTimeout 内の判定で最新値を参照するため ref で保持する
  const correctCountRef = useRef(0);
  const wrongCountRef = useRef(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(100);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checkedOptions, setCheckedOptions] = useState<Set<number>>(new Set());
  const [checkboxSubmitted, setCheckboxSubmitted] = useState(false);
  const [showDamage, setShowDamage] = useState<"player" | "enemy" | null>(null);
  const wonRef = useRef(false);

  const resetBattle = () => {
    if (!battle) return;
    setPlayerHp(battle.playerMaxHp);
    setEnemyHp(battle.enemyMaxHp);
    const ordered = battle.randomOrder ? shuffleArray(battle.questions) : [...battle.questions];
    setQueue(ordered.map(shuffleQuestionOptions));
    setQueueIndex(0);
    correctCountRef.current = 0;
    wrongCountRef.current = 0;
    setSelectedOption(null);
    setCheckedOptions(new Set());
    setCheckboxSubmitted(false);
    setShowDamage(null);
  };

  useEffect(() => {
    resetBattle();
    setBattleState("intro");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle]);

  useEffect(() => {
    switchTrack("trainer");
    return () => {
      if (!wonRef.current) switchTrack("gym");
    };
  }, [switchTrack]);

  if (!course || !battle) {
    return (
      <JpScene variant="washi" center>
        <div className="jp-frame rounded-xl bg-white/90 p-8 text-center space-y-4">
          <h2 className="font-mincho text-xl font-bold text-ink">戦闘が見つかりません</h2>
          <Button onClick={() => navigate("/select")} className="bg-fuji text-washi hover:bg-fuji-deep">
            道を選び直す
          </Button>
        </div>
      </JpScene>
    );
  }

  const palette = COURSE_PALETTES[course.color];
  const currentQuestion = queue[queueIndex];
  const isBoss = !course.stages.some((s) => s.id === battle.afterStageId + 1);
  const nextStage = course.stages.find((s) => s.id === battle.afterStageId + 1);

  const startBattle = () => {
    switchTrack(battle.battleBgm || (isBoss ? "finalBattle" : "battle"));
    setBattleState("question");
  };

  const advance = (enemyAfter: number, playerAfter: number) => {
    if (enemyAfter <= 0) {
      switchTrack("victory");
      setBattleState("victory");
      return;
    }
    if (playerAfter <= 0) {
      switchTrack("trainer");
      setBattleState("defeat");
      return;
    }
    if (queueIndex < queue.length - 1) {
      setQueueIndex(queueIndex + 1);
      setSelectedOption(null);
      setCheckedOptions(new Set());
      setCheckboxSubmitted(false);
      setBattleState("question");
    } else if (correctCountRef.current > wrongCountRef.current) {
      // 問題が尽きた: 正解数が不正解数より多ければ勝利
      switchTrack("victory");
      setBattleState("victory");
    } else {
      switchTrack("trainer");
      setBattleState("defeat");
    }
  };

  const resolve = (isCorrect: boolean) => {
    if (isCorrect) {
      setBattleState("correct");
      fireCorrectEffect();
      setShowDamage("enemy");
      const newEnemyHp = Math.max(0, enemyHp - battle.damageToEnemy);
      setEnemyHp(newEnemyHp);
      correctCountRef.current += 1;
      window.setTimeout(() => {
        setShowDamage(null);
        if (currentQuestion.explanation) setBattleState("explanation");
        else advance(newEnemyHp, playerHp);
      }, 1800);
    } else {
      setBattleState("incorrect");
      setShowDamage("player");
      const newPlayerHp = Math.max(0, playerHp - battle.damageToPlayer);
      setPlayerHp(newPlayerHp);
      wrongCountRef.current += 1;
      window.setTimeout(() => {
        setShowDamage(null);
        if (currentQuestion.explanation) setBattleState("explanation");
        else advance(enemyHp, newPlayerHp);
      }, 1800);
    }
  };

  const handleSelectOption = (index: number) => {
    if (selectedOption !== null || battleState !== "question") return;
    setSelectedOption(index);
    resolve(index === currentQuestion.correctIndex);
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
    if (checkboxSubmitted || battleState !== "question") return;
    setCheckboxSubmitted(true);
    const correctSet = new Set(currentQuestion.correctIndices ?? []);
    const ok = checkedOptions.size === correctSet.size && [...checkedOptions].every((i) => correctSet.has(i));
    resolve(ok);
  };

  const handleRetry = () => {
    switchTrack("trainer");
    resetBattle();
    setBattleState("intro");
  };

  const handleVictory = () => {
    wonRef.current = true;
    if (nextStage) {
      navigate(`/course/${course.id}/stage/${nextStage.id}`);
    } else {
      grantCourseClear(course.id);
      navigate(`/course/${course.id}/complete`);
    }
  };

  const playerHpPct = (playerHp / battle.playerMaxHp) * 100;
  const enemyHpPct = (enemyHp / battle.enemyMaxHp) * 100;
  const title = isBoss ? "最終試練" : "試練";

  // ===== イントロ =====
  if (battleState === "intro") {
    return (
      <JpScene variant="battle" wisteria={false} center>
        <div className="w-full max-w-2xl space-y-6 px-4 py-10">
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-shu shadow-2xl animate-pulse">
              <Swords className="h-10 w-10 text-washi" />
            </div>
            <h1 className="font-brush text-5xl md:text-6xl text-washi tracking-widest">{title}</h1>
            <p className="text-lg text-washi/80">
              <span className="font-mincho font-bold text-kin-light">{battle.enemyName}</span> が立ちはだかる！
            </p>
          </div>

          <div className="rounded-2xl border-2 border-shu/60 bg-washi/95 shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-b from-sumi-deep to-[#3a2233] px-6 py-6 text-center">
              <EnemyAvatar battle={battle} className="mx-auto" />
              <h2 className="mt-4 font-mincho text-3xl font-bold text-washi">{battle.enemyName}</h2>
              {battle.introMessage && (
                <p className="mt-3 whitespace-pre-line font-mincho text-base text-kin-light leading-relaxed">{battle.introMessage}</p>
              )}
            </div>
            <div className="space-y-5 px-6 py-6">
              <div className="rounded-lg border-2 border-kin/40 bg-kin-light/60 p-5">
                <h3 className="mb-3 font-mincho text-lg font-bold text-kin-deep">⚔️ 試練の掟</h3>
                <ul className="space-y-1.5 text-ink">
                  <li>• 正解すると敵に <strong className="text-shu">{battle.damageToEnemy}</strong> のダメージ</li>
                  <li>• 不正解だとあなたが <strong className="text-ryu">{battle.damageToPlayer}</strong> のダメージを受ける</li>
                  <li>• 敵のHPを0にすれば勝利！</li>
                  <li>• あなたのHPが0になると敗北…（何度でも再挑戦できる）</li>
                </ul>
              </div>
              <div className="flex items-center justify-around rounded-lg bg-gradient-to-r from-ryu-light to-shu-light p-4">
                <div className="text-center">
                  <div className="mb-1 flex items-center justify-center gap-1 font-bold text-ryu-deep">
                    <Heart className="h-5 w-5" /> あなた
                  </div>
                  <span className="rounded-full bg-ryu px-4 py-1.5 text-lg font-bold text-washi">HP {battle.playerMaxHp}</span>
                </div>
                <Swords className="h-8 w-8 text-sumi/50" />
                <div className="text-center">
                  <div className="mb-1 flex items-center justify-center gap-1 font-bold text-shu-deep">
                    <Skull className="h-5 w-5" /> 敵
                  </div>
                  <span className="rounded-full bg-shu px-4 py-1.5 text-lg font-bold text-washi">HP {battle.enemyMaxHp}</span>
                </div>
              </div>
              <Button onClick={startBattle} className="h-14 w-full bg-gradient-to-r from-shu to-shu-deep font-mincho text-xl tracking-widest text-washi shadow-lg">
                <Swords className="mr-2 h-6 w-6" />
                いざ、挑む
              </Button>
            </div>
          </div>
        </div>
      </JpScene>
    );
  }

  // ===== 勝利 =====
  if (battleState === "victory") {
    return (
      <JpScene variant="victory" petals center>
        <div className="w-full max-w-2xl space-y-6 px-4 py-10">
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-kin to-kin-deep shadow-2xl animate-bounce">
              <Trophy className="h-12 w-12 text-washi" />
            </div>
            <h1 className="font-brush text-6xl text-kin-deep tracking-widest">勝利</h1>
          </div>
          <div className="jp-frame rounded-2xl bg-white/90 p-6 space-y-5">
            <div className="text-center space-y-2">
              <p className="font-mincho text-2xl font-bold text-ink">{battle.enemyName} を退けた！</p>
              {battle.victoryMessage && <p className="whitespace-pre-line font-mincho text-base text-sumi leading-relaxed">{battle.victoryMessage}</p>}
            </div>
            {battle.nextLocationHint && (
              <div className="rounded-2xl border-4 border-fuji/40 bg-gradient-to-br from-fuji-light to-white p-6 text-center shadow-lg">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-fuji shadow-lg">
                  <MapPin className="h-8 w-8 text-washi" />
                </div>
                <h4 className="font-mincho text-2xl font-bold text-fuji-deep">次の目的地</h4>
                <p className="mt-3 whitespace-pre-line text-lg font-semibold leading-relaxed text-ink">{battle.nextLocationHint}</p>
              </div>
            )}
            <Button onClick={handleVictory} className="h-14 w-full bg-gradient-to-r from-kin to-kin-deep font-mincho text-xl tracking-widest text-washi">
              {nextStage ? "次の謎へ" : "道を踏破する"}
              <ArrowRight className="ml-2 h-6 w-6" />
            </Button>
          </div>
        </div>
      </JpScene>
    );
  }

  // ===== 敗北 =====
  if (battleState === "defeat") {
    return (
      <JpScene variant="night" wisteria={false} center>
        <div className="w-full max-w-2xl space-y-6 px-4 py-10">
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-sumi shadow-2xl">
              <Skull className="h-12 w-12 text-washi" />
            </div>
            <h1 className="font-brush text-6xl text-washi/90 tracking-widest">敗北</h1>
          </div>
          <div className="rounded-2xl border-2 border-washi/20 bg-washi/95 p-6 space-y-5">
            <div className="text-center space-y-2">
              <p className="font-mincho text-2xl font-bold text-ink">{battle.enemyName} に敗れた…</p>
              <p className="text-sumi">力を蓄えて、もう一度挑もう。</p>
            </div>
            <div className="space-y-3">
              <Button onClick={handleRetry} className="h-14 w-full bg-gradient-to-r from-ryu to-ryu-deep font-mincho text-xl tracking-widest text-washi">
                <RotateCcw className="mr-2 h-6 w-6" />
                再び挑む
              </Button>
              <Button onClick={() => navigate("/select")} variant="outline" className="h-12 w-full">
                <Home className="mr-2 h-5 w-5" />
                道を選び直す
              </Button>
            </div>
          </div>
        </div>
      </JpScene>
    );
  }

  if (!currentQuestion) return null;

  // ===== 戦闘中 =====
  return (
    <JpScene variant="battle" wisteria={false}>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        {/* HP */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className={`rounded-xl border-2 bg-washi/95 p-4 ${showDamage === "player" ? "animate-shake border-shu" : "border-ryu/40"}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex min-w-0 items-center gap-2 font-bold text-ryu-deep">
                <Heart className="h-5 w-5 flex-shrink-0" /> あなた
              </span>
              <span className="flex-shrink-0 whitespace-nowrap rounded-full bg-ryu px-3 py-0.5 text-sm font-bold text-washi">
                {playerHp} / {battle.playerMaxHp}
              </span>
            </div>
            <Progress value={playerHpPct} className="h-5 bg-washi-dark [&>div]:bg-ryu" />
          </div>
          <div className={`rounded-xl border-2 bg-washi/95 p-4 ${showDamage === "enemy" ? "animate-shake border-kin" : "border-shu/40"}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex min-w-0 items-center gap-2 font-bold text-shu-deep">
                <Skull className="h-5 w-5 flex-shrink-0" />
                <span className="truncate">{battle.enemyName}</span>
              </span>
              <span className="flex-shrink-0 whitespace-nowrap rounded-full bg-shu px-3 py-0.5 text-sm font-bold text-washi">
                {enemyHp} / {battle.enemyMaxHp}
              </span>
            </div>
            <Progress value={enemyHpPct} className="h-5 bg-washi-dark [&>div]:bg-shu" />
          </div>
        </div>

        {/* 敵 */}
        <div className="flex justify-center">
          <EnemyAvatar battle={battle} sizeClass="w-44 h-44" shaking={showDamage === "enemy"} />
        </div>

        {/* 解説 */}
        {battleState === "explanation" && currentQuestion.explanation && (
          <div className="overflow-hidden rounded-xl border-2 border-take/50 bg-washi/95 shadow-xl">
            <div className="flex items-center gap-2 border-b border-take/20 bg-take-light px-5 py-3">
              <BookOpen className="h-6 w-6 text-take-deep" />
              <h3 className="font-mincho text-xl font-bold text-take-deep">解説</h3>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-lg border-2 border-kin/40 bg-kin-light/60 p-4">
                <h4 className="mb-1 text-sm font-bold text-kin-deep">正解</h4>
                <p className="text-lg font-bold text-ink">
                  {currentQuestion.type === "checkbox"
                    ? (currentQuestion.correctIndices ?? []).map((i) => currentQuestion.options[i]).join(" / ")
                    : currentQuestion.options[currentQuestion.correctIndex ?? 0]}
                </p>
              </div>
              <p className="whitespace-pre-line text-lg leading-relaxed text-ink">{currentQuestion.explanation}</p>
              {currentQuestion.explanationImage && (
                <div className="flex justify-center">
                  <img src={currentQuestion.explanationImage} alt="解説画像" className="w-full max-w-[320px] rounded-xl shadow-md" />
                </div>
              )}
              <Button onClick={() => advance(enemyHp, playerHp)} className="h-12 w-full bg-gradient-to-r from-take to-take-deep font-mincho text-lg tracking-wider text-washi">
                次の問題へ
              </Button>
            </div>
          </div>
        )}

        {/* クイズ */}
        {battleState !== "explanation" && (
          <div className="overflow-hidden rounded-xl bg-washi/95 shadow-xl">
            <div className={`border-b px-5 py-4 ${palette.headerBg} ${palette.border}`}>
              <p className="text-center text-xs text-sumi">第{queueIndex + 1}問 ／ {queue.length}問</p>
              <h3 className="mt-1 text-center font-mincho text-xl md:text-2xl font-bold text-ink">{currentQuestion.question}</h3>
              {currentQuestion.type === "checkbox" && <p className="mt-2 text-center text-sm text-sumi">正しいものをすべて選んでください</p>}
            </div>
            <div className="space-y-4 p-5">
              {currentQuestion.type !== "checkbox" && (
                <div className="grid gap-3">
                  {currentQuestion.options.map((option, index) => {
                    const isSelected = selectedOption === index;
                    const isCorrect = index === currentQuestion.correctIndex;
                    const showResult = selectedOption !== null;
                    let cls = "h-auto py-4 text-lg justify-start text-left whitespace-normal break-words disabled:opacity-100 border-fuji/30 bg-white";
                    if (showResult) {
                      if (isSelected && isCorrect) cls += " bg-take text-washi border-take hover:bg-take";
                      else if (isSelected && !isCorrect) cls += " bg-shu text-washi border-shu hover:bg-shu";
                      else if (isCorrect) cls += " bg-take-light border-take";
                    }
                    return (
                      <Button key={index} variant="outline" className={cls} disabled={selectedOption !== null} onClick={() => handleSelectOption(index)}>
                        <span className="mr-3 font-bold">{String.fromCharCode(65 + index)}.</span>
                        {option}
                      </Button>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === "checkbox" && (
                <div className="grid gap-3">
                  {currentQuestion.options.map((option, index) => {
                    const isChecked = checkedOptions.has(index);
                    const isCorrectOption = (currentQuestion.correctIndices ?? []).includes(index);
                    let cls = "h-auto py-4 text-lg justify-start text-left whitespace-normal break-words disabled:opacity-100";
                    if (checkboxSubmitted) {
                      if (isChecked && isCorrectOption) cls += " bg-take text-washi border-take hover:bg-take";
                      else if (isChecked && !isCorrectOption) cls += " bg-shu text-washi border-shu hover:bg-shu";
                      else if (isCorrectOption) cls += " bg-take-light border-take";
                      else cls += " border-fuji/30 bg-white";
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
                    <Button onClick={handleSubmitCheckbox} disabled={checkedOptions.size === 0} className={`mt-1 h-12 w-full font-mincho text-lg tracking-wider ${palette.button}`}>
                      回答する
                    </Button>
                  )}
                </div>
              )}

              {battleState === "correct" && (
                <div className="flex items-center gap-2 rounded-md border border-take/40 bg-take-light p-3 text-lg font-bold text-take-deep">
                  <Zap className="h-5 w-5" />
                  正解！ 敵に {battle.damageToEnemy} のダメージ！
                </div>
              )}
              {battleState === "incorrect" && (
                <div className="flex items-center gap-2 rounded-md border border-shu/40 bg-shu-light p-3 text-lg font-bold text-shu-deep">
                  <Skull className="h-5 w-5" />
                  不正解… {battle.damageToPlayer} のダメージを受けた！
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </JpScene>
  );
}
