/**
 * 戦闘パート（中間戦・ボス戦）1件分の編集カード
 *
 * 折りたたみの開閉以外は state を持たず、すべて親の onChange 経由で更新する（props 駆動）。
 */
import { useState } from "react";
import { ChevronDown, ChevronUp, Copy, Trash2 } from "lucide-react";
import {
  BGM_TRACK_IDS,
  type BattleData,
  type BattleQuestion,
  type BgmTrackId,
  type StageData,
  type ValidationIssue,
} from "../data/festival-types";
import { createEmptyQuestion } from "../data/festival-store";
import { BGM_TRACK_LABELS } from "../context/BgmContext";
import { ENEMY_EMOJI_SUGGESTIONS } from "./editor-config";
import {
  Field,
  TextInput,
  TextArea,
  NumberInput,
  SelectInput,
  Toggle,
  SectionCard,
  SmallButton,
  EmojiPicker,
  Notice,
} from "./ui";
import ImageField from "./ImageField";
import QuestionEditor from "./QuestionEditor";

export interface BattleEditorProps {
  battle: BattleData;
  /** 0 始まり */
  index: number;
  /** 発生タイミングの選択肢用（id と location） */
  stages: StageData[];
  onChange: (battle: BattleData) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  /** この戦闘に関する検証結果 */
  issues: ValidationIssue[];
  defaultOpen?: boolean;
}

/** 「（標準）」= "" ↔ undefined */
const BGM_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "（標準）" },
  ...BGM_TRACK_IDS.map((id) => ({ value: id as string, label: BGM_TRACK_LABELS[id] })),
];

const isBgmTrackId = (v: string): v is BgmTrackId => (BGM_TRACK_IDS as readonly string[]).includes(v);

/** 配列などを共有しない複製（undefined のキーは落ちる） */
const cloneQuestion = (q: BattleQuestion): BattleQuestion => JSON.parse(JSON.stringify(q)) as BattleQuestion;

const roundTo = (n: number, digits: number) => {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
};

export default function BattleEditor({
  battle,
  index,
  stages,
  onChange,
  onRemove,
  onDuplicate,
  issues,
  defaultOpen = false,
}: BattleEditorProps) {
  const [open, setOpen] = useState(defaultOpen);
  const toggleOpen = () => setOpen((o) => !o);

  const update = (patch: Partial<BattleData>) => onChange({ ...battle, ...patch });
  const setQuestions = (questions: BattleQuestion[]) => onChange({ ...battle, questions });

  const questions = battle.questions;
  const enemyNameLabel = battle.enemyName.trim() || "（敵の名前未設定）";

  // ----- 画像の調整 -----
  const scale = battle.enemyImageScale ?? 1;
  const flip = battle.enemyImageFlip ?? false;
  const offsetY = battle.enemyImageOffsetY ?? "";

  // ----- 計算メモ -----
  const hitsNeeded = Math.ceil(battle.enemyMaxHp / Math.max(1, battle.damageToEnemy));
  const missesToLose = battle.damageToPlayer > 0 ? Math.ceil(battle.playerMaxHp / battle.damageToPlayer) : null;
  const cannotDefeat = questions.length < hitsNeeded;

  // ----- 検証結果 -----
  const errorCount = issues.filter((i) => i.level === "error").length;
  const warnCount = issues.length - errorCount;

  // ----- 発生タイミング -----
  const stageOptions: Array<{ value: number; label: string }> = stages.map((s) => ({
    value: s.id,
    label: `第${s.id}問（${s.location.trim() || "場所未設定"}）の後`,
  }));
  if (!stages.some((s) => s.id === battle.afterStageId)) {
    // 存在しない謎を指している場合も選択肢に出して、現在値が見えるようにする
    stageOptions.push({ value: battle.afterStageId, label: `第${battle.afterStageId}問の後（この謎は存在しません）` });
  }

  const handleRemove = () => {
    if (window.confirm(`戦闘${index + 1}「${enemyNameLabel}」を削除しますか？\nこの操作は元に戻せません。`)) {
      onRemove();
    }
  };

  // ----- クイズ操作 -----
  const updateQuestion = (qi: number, q: BattleQuestion) =>
    setQuestions(questions.map((x, i) => (i === qi ? q : x)));

  const removeQuestion = (qi: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== qi));
  };

  const duplicateQuestion = (qi: number) => {
    const next = [...questions];
    next.splice(qi + 1, 0, cloneQuestion(questions[qi]));
    setQuestions(next);
  };

  const moveQuestion = (qi: number, dir: -1 | 1) => {
    const to = qi + dir;
    if (to < 0 || to >= questions.length) return;
    const next = [...questions];
    [next[qi], next[to]] = [next[to], next[qi]];
    setQuestions(next);
  };

  const addQuestion = () => setQuestions([...questions, createEmptyQuestion()]);

  return (
    <section
      className={`rounded-xl border bg-white/90 shadow-sm ${errorCount > 0 ? "border-shu/40" : "border-fuji/20"}`}
    >
      {/* ===== ヘッダー ===== */}
      <header
        className={`flex flex-wrap items-center gap-2 px-3 py-3 sm:px-4 ${open ? "border-b border-fuji/10" : ""}`}
      >
        <button
          type="button"
          onClick={toggleOpen}
          aria-expanded={open}
          className="min-w-[11rem] flex-1 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-fuji/40"
        >
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="whitespace-nowrap font-mincho text-base font-bold text-ink">戦闘{index + 1}</span>
            <span className={`text-sm font-semibold ${battle.enemyName.trim() ? "text-ink" : "text-sumi/60"}`}>
              {enemyNameLabel}
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sumi/80">
            <span>第{battle.afterStageId}問の後</span>
            <span aria-hidden="true">・</span>
            <span>クイズ{questions.length}問</span>
            {issues.length > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 font-semibold ${
                  errorCount > 0 ? "bg-shu-light text-shu-deep" : "bg-kin-light text-kin-deep"
                }`}
              >
                {errorCount > 0 && `エラー${errorCount}件`}
                {errorCount > 0 && warnCount > 0 && "・"}
                {warnCount > 0 && `注意${warnCount}件`}
              </span>
            )}
          </div>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <SmallButton tone="ghost" onClick={onDuplicate} title="この戦闘を複製">
            <Copy size={14} aria-hidden="true" />
            <span className="hidden sm:inline">複製</span>
            <span className="sr-only sm:hidden">複製</span>
          </SmallButton>
          <SmallButton tone="danger" onClick={handleRemove} title="この戦闘を削除">
            <Trash2 size={14} aria-hidden="true" />
            <span className="hidden sm:inline">削除</span>
            <span className="sr-only sm:hidden">削除</span>
          </SmallButton>
          <SmallButton tone="ghost" onClick={toggleOpen} title={open ? "閉じる" : "開く"}>
            {open ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
            <span className="sr-only">{open ? "閉じる" : "開く"}</span>
          </SmallButton>
        </div>
      </header>

      {open && (
        <div className="space-y-4 px-3 py-4 sm:px-4">
          {/* ===== 検証結果 ===== */}
          {issues.length > 0 && (
            <Notice tone={errorCount > 0 ? "error" : "warn"}>
              <ul className="list-disc space-y-0.5 pl-4">
                {issues.map((issue, i) => (
                  <li key={i}>
                    {issue.level === "error" ? "エラー: " : "注意: "}
                    {issue.message}
                  </li>
                ))}
              </ul>
            </Notice>
          )}

          {/* ===== 敵の設定 ===== */}
          <SectionCard title="敵の設定" tone="shu" description="戦闘画面に表示される敵の見た目とセリフ">
            <Field label="敵の名前" required>
              <TextInput
                value={battle.enemyName}
                onChange={(v) => update({ enemyName: v })}
                placeholder="例: 藤龍"
                maxLength={30}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-4">
                <Field label="敵のアイコン" help="画像が無いときにこの絵文字が表示されます">
                  <EmojiPicker
                    value={battle.enemyIcon ?? ""}
                    onChange={(v) => update({ enemyIcon: v || undefined })}
                    suggestions={ENEMY_EMOJI_SUGGESTIONS}
                  />
                </Field>

                <ImageField
                  label="敵の画像"
                  help="設定すると絵文字の代わりに表示されます"
                  value={battle.enemyImage}
                  onChange={(v: string | undefined) => update({ enemyImage: v })}
                  previewShape="circle"
                />

                {battle.enemyImage && (
                  <div className="space-y-3 rounded-md border border-fuji/20 bg-washi/60 p-3">
                    <p className="text-sm font-semibold text-ink">画像の調整</p>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="拡大率" help="0.5〜3（未設定は 1）">
                        <NumberInput
                          value={scale}
                          onChange={(v) => update({ enemyImageScale: roundTo(v, 2) })}
                          min={0.5}
                          max={3}
                          step={0.1}
                        />
                      </Field>
                      <Field label="縦位置" help="例: 10%（下へ）/ -15%（上へ）">
                        <TextInput
                          value={offsetY}
                          onChange={(v) => update({ enemyImageOffsetY: v.trim() || undefined })}
                          placeholder="0%"
                        />
                      </Field>
                    </div>
                    <Toggle
                      checked={flip}
                      onChange={(v) => update({ enemyImageFlip: v || undefined })}
                      label="左右反転"
                      help="敵がプレイヤーの方を向くように向きを変えます"
                    />
                  </div>
                )}
              </div>

              <Field label="実際の見え方" help="戦闘画面での敵の表示イメージです">
                <div className="flex flex-col items-center gap-2 rounded-md border border-fuji/20 bg-sumi-light p-4">
                  <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-shu/60 bg-sumi-deep">
                    {battle.enemyImage ? (
                      <img
                        src={battle.enemyImage}
                        alt={enemyNameLabel}
                        className="h-full w-full object-contain"
                        style={{
                          transform: `scale(${flip ? -scale : scale}, ${scale}) translateY(${offsetY || "0%"})`,
                        }}
                      />
                    ) : (
                      <span className="text-7xl leading-none" aria-label={battle.enemyIcon ? "敵のアイコン" : "未設定"}>
                        {battle.enemyIcon || "？"}
                      </span>
                    )}
                  </div>
                  <p className="font-mincho text-sm font-bold text-ink">{enemyNameLabel}</p>
                </div>
              </Field>
            </div>

            <Field label="登場時のセリフ" help="戦闘が始まるときに表示されます">
              <TextArea
                value={battle.introMessage ?? ""}
                onChange={(v) => update({ introMessage: v || undefined })}
                rows={2}
                placeholder="例: 我が眠りを妨げる者よ、知恵を示せ"
              />
            </Field>
          </SectionCard>

          {/* ===== バトル設定 ===== */}
          <SectionCard title="バトル設定" tone="ryu" description="発生タイミングと HP・ダメージのバランス">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="発生タイミング"
                help="最後の謎の後に置くとボス戦になり、勝利でコースクリアです"
                className="sm:col-span-2"
              >
                <SelectInput<number>
                  value={battle.afterStageId}
                  onChange={(v) => update({ afterStageId: v })}
                  options={stageOptions}
                />
              </Field>

              <Field label="敵のHP">
                <NumberInput value={battle.enemyMaxHp} onChange={(v) => update({ enemyMaxHp: v })} min={1} />
              </Field>
              <Field label="あなたのHP">
                <NumberInput value={battle.playerMaxHp} onChange={(v) => update({ playerMaxHp: v })} min={1} />
              </Field>
              <Field label="正解時に敵に与えるダメージ">
                <NumberInput value={battle.damageToEnemy} onChange={(v) => update({ damageToEnemy: v })} min={1} />
              </Field>
              <Field label="不正解時に受けるダメージ" help="0 にすると不正解でも負けません">
                <NumberInput value={battle.damageToPlayer} onChange={(v) => update({ damageToPlayer: v })} min={0} />
              </Field>

              <div className="sm:col-span-2">
                <Toggle
                  checked={battle.randomOrder !== false}
                  onChange={(v) => update({ randomOrder: v })}
                  label="出題順をランダムにする"
                  help="オフにすると上から順に出題します"
                />
              </div>

              <Field label="勝利時の「次の目的地」" help="勝利画面に表示する案内（空なら表示しません）">
                <TextArea
                  value={battle.nextLocationHint ?? ""}
                  onChange={(v) => update({ nextLocationHint: v || undefined })}
                  rows={2}
                  placeholder="例: 2号館1階のロビーへ向かおう"
                />
              </Field>
              <Field label="勝利時のメッセージ">
                <TextArea
                  value={battle.victoryMessage ?? ""}
                  onChange={(v) => update({ victoryMessage: v || undefined })}
                  rows={2}
                  placeholder="例: 見事だ……先へ進むがよい"
                />
              </Field>

              <Field label="戦闘BGM" help="（標準）は「戦闘（標準）」の曲です">
                <SelectInput<string>
                  value={battle.battleBgm ?? ""}
                  onChange={(v) => update({ battleBgm: isBgmTrackId(v) ? v : undefined })}
                  options={BGM_OPTIONS}
                />
              </Field>
            </div>

            <Notice tone={cannotDefeat ? "warn" : "info"}>
              <p>
                敵を倒すのに必要な正解数: <strong>{hitsNeeded}</strong>問 ／ 敗北までの不正解数:{" "}
                <strong>{missesToLose === null ? "なし" : `${missesToLose}問`}</strong>
                {missesToLose === null && "（無敵）"} ／ 問題数: <strong>{questions.length}</strong>問
              </p>
              {cannotDefeat && (
                <p className="mt-1">
                  全問正解しても倒せません。問題が尽きたときは正解数が不正解数より多ければ勝利になります
                </p>
              )}
            </Notice>
          </SectionCard>

          {/* ===== クイズ ===== */}
          <SectionCard
            title="クイズ"
            tone="fuji"
            description={`${questions.length}問 ／ 正解すると敵に、不正解だとあなたにダメージが入ります`}
          >
            {questions.length === 0 && (
              <Notice tone="error">クイズが1問もありません。「＋ クイズを追加」で追加してください</Notice>
            )}
            {questions.map((q, qi) => (
              <QuestionEditor
                key={qi}
                question={q}
                index={qi}
                total={questions.length}
                onChange={(next) => updateQuestion(qi, next)}
                onRemove={() => removeQuestion(qi)}
                onDuplicate={() => duplicateQuestion(qi)}
                onMoveUp={() => moveQuestion(qi, -1)}
                onMoveDown={() => moveQuestion(qi, 1)}
              />
            ))}
            <SmallButton tone="primary" onClick={addQuestion}>
              ＋ クイズを追加
            </SmallButton>
          </SectionCard>
        </div>
      )}
    </section>
  );
}
