/**
 * 戦闘パートのクイズ1問分の編集フォーム
 *
 * 内部に state を持たず、親から渡された question を onChange で更新する（props 駆動）。
 */
import { useId } from "react";
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import type { BattleQuestion } from "../data/festival-types";
import { Field, TextInput, TextArea, SelectInput, SmallButton } from "./ui";
import ImageField from "./ImageField";

/** 選択肢の最小数 */
export const QUESTION_MIN_OPTIONS = 2;
/** 選択肢の最大数 */
export const QUESTION_MAX_OPTIONS = 8;

export interface QuestionEditorProps {
  question: BattleQuestion;
  /** 0 始まり */
  index: number;
  /** 問題の総数（削除・移動ボタンの有効判定用） */
  total: number;
  onChange: (question: BattleQuestion) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

type QuestionType = NonNullable<BattleQuestion["type"]>;

const TYPE_OPTIONS: Array<{ value: QuestionType; label: string }> = [
  { value: "single", label: "1つ選ぶ" },
  { value: "checkbox", label: "複数選ぶ" },
];

export default function QuestionEditor({
  question,
  index,
  total,
  onChange,
  onRemove,
  onDuplicate,
  onMoveUp,
  onMoveDown,
}: QuestionEditorProps) {
  const radioName = useId();
  const type: QuestionType = question.type === "checkbox" ? "checkbox" : "single";
  const options = question.options;
  const correctIndices = question.correctIndices ?? [];

  const update = (patch: Partial<BattleQuestion>) => onChange({ ...question, ...patch });

  /** 形式の切替。正解の指定を新しい形式に引き継ぐ */
  const changeType = (next: QuestionType) => {
    if (next === type) return;
    if (next === "checkbox") {
      update({
        type: "checkbox",
        correctIndices: question.correctIndex !== undefined ? [question.correctIndex] : [],
      });
    } else {
      update({
        type: "single",
        correctIndex: question.correctIndices?.[0] ?? 0,
      });
    }
  };

  const setOption = (i: number, text: string) => {
    const next = [...options];
    next[i] = text;
    update({ options: next });
  };

  const addOption = () => {
    if (options.length >= QUESTION_MAX_OPTIONS) return;
    update({ options: [...options, ""] });
  };

  /** 選択肢を削除し、正解インデックスをずらして補正する */
  const removeOption = (i: number) => {
    if (options.length <= QUESTION_MIN_OPTIONS) return;
    const nextOptions = options.filter((_, j) => j !== i);
    const patch: Partial<BattleQuestion> = { options: nextOptions };
    if (question.correctIndex !== undefined) {
      let ci = question.correctIndex;
      if (ci === i) ci = 0;
      else if (ci > i) ci -= 1;
      patch.correctIndex = Math.max(0, Math.min(ci, nextOptions.length - 1));
    }
    if (question.correctIndices) {
      patch.correctIndices = question.correctIndices
        .filter((x) => x !== i)
        .map((x) => (x > i ? x - 1 : x));
    }
    update(patch);
  };

  const toggleCorrect = (i: number, checked: boolean) => {
    const set = new Set(correctIndices);
    if (checked) set.add(i);
    else set.delete(i);
    update({ correctIndices: [...set].sort((a, b) => a - b) });
  };

  return (
    <div className="rounded-lg border border-fuji/20 bg-washi/60">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-fuji/10 px-3 py-2">
        <h4 className="font-mincho text-sm font-bold text-ink">問{index + 1}</h4>
        <div className="ml-auto flex items-center gap-1">
          <SmallButton tone="ghost" onClick={onMoveUp} disabled={index <= 0} title="上へ移動">
            <ArrowUp size={16} aria-hidden="true" />
            <span className="sr-only">上へ移動</span>
          </SmallButton>
          <SmallButton tone="ghost" onClick={onMoveDown} disabled={index >= total - 1} title="下へ移動">
            <ArrowDown size={16} aria-hidden="true" />
            <span className="sr-only">下へ移動</span>
          </SmallButton>
          <SmallButton tone="ghost" onClick={onDuplicate} title="この問題を複製">
            <Copy size={14} aria-hidden="true" />
            複製
          </SmallButton>
          <SmallButton tone="danger" onClick={onRemove} disabled={total <= 1} title="この問題を削除">
            <Trash2 size={14} aria-hidden="true" />
            削除
          </SmallButton>
        </div>
      </header>

      <div className="space-y-4 px-3 py-3">
        <Field label="問題文" required>
          <TextArea
            value={question.question}
            onChange={(v) => update({ question: v })}
            rows={2}
            placeholder="例: 藤の花が見ごろを迎えるのは何月？"
          />
        </Field>

        <Field label="形式" help="「複数選ぶ」は正解をすべて選んだときだけ正解になります">
          <SelectInput<QuestionType> value={type} onChange={changeType} options={TYPE_OPTIONS} />
        </Field>

        <Field
          label="選択肢"
          required
          help={`${QUESTION_MIN_OPTIONS}〜${QUESTION_MAX_OPTIONS}個。左の${type === "single" ? "◯" : "☑"}で正解を指定します`}
        >
          <div className="space-y-2">
            {options.map((opt, i) => {
              const isCorrect = type === "single" ? question.correctIndex === i : correctIndices.includes(i);
              return (
                <div key={i} className="flex items-center gap-2">
                  <label
                    className={`flex flex-shrink-0 cursor-pointer select-none items-center gap-1 text-xs font-semibold ${
                      isCorrect ? "text-take-deep" : "text-sumi/70"
                    }`}
                  >
                    {type === "single" ? (
                      <input
                        type="radio"
                        name={radioName}
                        checked={question.correctIndex === i}
                        onChange={() => update({ correctIndex: i })}
                        className="h-4 w-4 accent-fuji"
                      />
                    ) : (
                      <input
                        type="checkbox"
                        checked={correctIndices.includes(i)}
                        onChange={(e) => toggleCorrect(i, e.target.checked)}
                        className="h-4 w-4 accent-fuji"
                      />
                    )}
                    正解
                  </label>
                  <TextInput value={opt} onChange={(v) => setOption(i, v)} placeholder={`選択肢${i + 1}`} />
                  <SmallButton
                    tone="ghost"
                    onClick={() => removeOption(i)}
                    disabled={options.length <= QUESTION_MIN_OPTIONS}
                    title="この選択肢を削除"
                  >
                    ✕
                  </SmallButton>
                </div>
              );
            })}
            <SmallButton tone="secondary" onClick={addOption} disabled={options.length >= QUESTION_MAX_OPTIONS}>
              ＋ 選択肢を追加
            </SmallButton>
          </div>
        </Field>

        <Field label="解説" help="回答後に表示されます（空なら表示しません）">
          <TextArea
            value={question.explanation ?? ""}
            onChange={(v) => update({ explanation: v || undefined })}
            rows={2}
            placeholder="例: 藤の花は4月下旬〜5月上旬に見ごろを迎えます"
          />
        </Field>

        <ImageField
          label="解説の画像"
          help="解説と一緒に表示する画像（任意）"
          value={question.explanationImage}
          onChange={(v: string | undefined) => update({ explanationImage: v })}
          previewShape="wide"
        />
      </div>
    </div>
  );
}
