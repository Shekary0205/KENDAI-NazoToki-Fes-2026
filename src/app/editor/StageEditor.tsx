/**
 * 謎解き（1問）の編集カード
 */
import { useId, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Copy, Swords, Trash2 } from "lucide-react";

import {
  BGM_TRACK_IDS,
  type BgmTrackId,
  type StageAnswerType,
  type StageData,
  type ValidationIssue,
} from "../data/festival-types";
import { BGM_TRACK_LABELS } from "../context/BgmContext";
import { Field, Notice, SelectInput, SmallButton, StringListEditor, TextArea, TextInput, Toggle } from "./ui";
import ImageField from "./ImageField";

export interface StageEditorProps {
  stage: StageData;
  /** 0 始まり */
  index: number;
  /** コース内の謎の数 */
  total: number;
  onChange: (stage: StageData) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  onDuplicate: () => void;
  /** この謎の後に戦闘が設定されているか */
  hasBattleAfter: boolean;
  /** この謎に関する検証結果（呼び出し側で絞り込み済み） */
  issues: ValidationIssue[];
  defaultOpen?: boolean;
}

const TYPE_LABELS: Record<StageAnswerType, string> = {
  text: "文字入力",
  select: "選択式（1つ）",
  checkbox: "複数選択",
  "multi-input": "複数の入力欄",
};

const TYPE_OPTIONS: Array<{ value: StageAnswerType; label: string }> = (
  Object.keys(TYPE_LABELS) as StageAnswerType[]
).map((t) => ({ value: t, label: TYPE_LABELS[t] }));

const BGM_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "（標準）" },
  ...BGM_TRACK_IDS.map((id) => ({ value: id, label: BGM_TRACK_LABELS[id] })),
];

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 8;

/** 回答形式を切り替えたとき、その形式に必要な既定値を補う */
const withTypeDefaults = (stage: StageData, type: StageAnswerType): StageData => {
  const next: StageData = { ...stage, type };
  if (type === "select" || type === "checkbox") {
    const options = [...(next.options ?? [])];
    while (options.length < MIN_OPTIONS) options.push("");
    next.options = options;
    if (type === "select" && (next.correctIndex === undefined || next.correctIndex >= options.length)) {
      next.correctIndex = 0;
    }
    if (type === "checkbox" && !next.correctIndices) next.correctIndices = [];
  }
  if (type === "multi-input") {
    const multiAnswers = next.multiAnswers && next.multiAnswers.length > 0 ? next.multiAnswers : [[""]];
    const inputLabels = multiAnswers.map((_, i) => next.inputLabels?.[i] ?? "");
    next.multiAnswers = multiAnswers.map((a) => (a.length > 0 ? a : [""]));
    next.inputLabels = inputLabels;
  }
  return next;
};

export default function StageEditor({
  stage,
  index,
  total,
  onChange,
  onRemove,
  onMove,
  onDuplicate,
  hasBattleAfter,
  issues,
  defaultOpen = false,
}: StageEditorProps) {
  const [open, setOpen] = useState(defaultOpen);
  const uid = useId();

  const type: StageAnswerType = stage.type ?? "text";
  const isLast = index === total - 1;
  const errorCount = issues.filter((i) => i.level === "error").length;
  const warnCount = issues.length - errorCount;

  const update = (patch: Partial<StageData>) => onChange({ ...stage, ...patch });

  const handleRemove = () => {
    const name = stage.location.trim() || "（場所未設定）";
    if (window.confirm(`第${index + 1}問「${name}」を削除しますか？\nこの操作は元に戻せません。`)) onRemove();
  };

  // ===== select / checkbox の選択肢 =====
  const options = stage.options ?? [];

  const setOption = (i: number, text: string) => {
    const next = [...options];
    next[i] = text;
    update({ options: next });
  };

  const addOption = () => {
    if (options.length >= MAX_OPTIONS) return;
    update({ options: [...options, ""] });
  };

  const removeOption = (i: number) => {
    if (options.length <= MIN_OPTIONS) return;
    const nextOptions = options.filter((_, j) => j !== i);
    const patch: Partial<StageData> = { options: nextOptions };
    if (stage.correctIndex !== undefined) {
      const c = stage.correctIndex;
      patch.correctIndex = Math.min(c > i ? c - 1 : c, nextOptions.length - 1);
    }
    if (stage.correctIndices) {
      patch.correctIndices = stage.correctIndices.filter((c) => c !== i).map((c) => (c > i ? c - 1 : c));
    }
    update(patch);
  };

  const toggleCorrectIndex = (i: number) => {
    const cur = stage.correctIndices ?? [];
    const next = cur.includes(i) ? cur.filter((c) => c !== i) : [...cur, i].sort((a, b) => a - b);
    update({ correctIndices: next });
  };

  // ===== multi-input の入力欄 =====
  const multiAnswers = stage.multiAnswers ?? [];
  const inputLabels = stage.inputLabels ?? [];

  const setMultiAnswers = (i: number, answers: string[]) => {
    const next = multiAnswers.map((a, j) => (j === i ? answers : a));
    update({ multiAnswers: next });
  };

  const setInputLabel = (i: number, label: string) => {
    const next = multiAnswers.map((_, j) => inputLabels[j] ?? "");
    next[i] = label;
    update({ inputLabels: next });
  };

  const addInputField = () => {
    update({
      multiAnswers: [...multiAnswers, [""]],
      inputLabels: [...multiAnswers.map((_, j) => inputLabels[j] ?? ""), ""],
    });
  };

  const removeInputField = (i: number) => {
    if (multiAnswers.length <= 1) return;
    update({
      multiAnswers: multiAnswers.filter((_, j) => j !== i),
      inputLabels: multiAnswers.map((_, j) => inputLabels[j] ?? "").filter((_, j) => j !== i),
    });
  };

  const borderTone = errorCount > 0 ? "border-shu/40" : warnCount > 0 ? "border-kin/40" : "border-fuji/20";

  return (
    <section className={`rounded-xl border bg-white/90 shadow-sm ${borderTone}`}>
      {/* ヘッダー */}
      <header className={`flex flex-wrap items-center gap-2 px-3 py-2.5 sm:px-4 ${open ? "border-b border-fuji/10" : ""}`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={`${uid}-body`}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left hover:bg-washi-dark/60 -mx-1 px-1 py-0.5"
        >
          <span className="flex-shrink-0 text-sumi">{open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
          <span className="flex-shrink-0 font-mincho text-base font-bold text-fuji-deep">第{index + 1}問</span>
          <span className={`min-w-0 truncate text-sm ${stage.location.trim() ? "text-ink" : "text-sumi/60"}`}>
            {stage.location.trim() || "（場所未設定）"}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1">
          <span className="rounded-full bg-fuji-light px-2 py-0.5 text-[11px] font-semibold text-fuji-deep">{TYPE_LABELS[type]}</span>
          {hasBattleAfter && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-shu-light px-2 py-0.5 text-[11px] font-semibold text-shu-deep">
              <Swords size={11} /> 戦闘あり
            </span>
          )}
          {errorCount > 0 && (
            <span className="rounded-full bg-shu px-2 py-0.5 text-[11px] font-semibold text-white" title="エラー">
              エラー {errorCount}
            </span>
          )}
          {warnCount > 0 && (
            <span className="rounded-full bg-kin px-2 py-0.5 text-[11px] font-semibold text-white" title="注意">
              注意 {warnCount}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <SmallButton tone="ghost" onClick={() => onMove(-1)} disabled={index === 0} title="上へ移動" className="px-2">
            <ArrowUp size={16} />
            <span className="sr-only">上へ</span>
          </SmallButton>
          <SmallButton tone="ghost" onClick={() => onMove(1)} disabled={index >= total - 1} title="下へ移動" className="px-2">
            <ArrowDown size={16} />
            <span className="sr-only">下へ</span>
          </SmallButton>
          <SmallButton tone="ghost" onClick={onDuplicate} title="複製" className="px-2">
            <Copy size={16} />
            <span className="sr-only">複製</span>
          </SmallButton>
          <SmallButton tone="danger" onClick={handleRemove} disabled={total <= 1} title={total <= 1 ? "コースには最低1問必要です" : "削除"} className="px-2">
            <Trash2 size={16} />
            <span className="sr-only">削除</span>
          </SmallButton>
        </div>
      </header>

      {/* 本文 */}
      {open && (
        <div id={`${uid}-body`} className="space-y-5 px-3 py-4 sm:px-4">
          {issues.length > 0 && (
            <div className="space-y-1.5">
              {issues.map((issue, i) => (
                <Notice key={`${issue.level}-${i}`} tone={issue.level === "error" ? "error" : "warn"}>
                  {issue.message}
                </Notice>
              ))}
            </div>
          )}

          {/* 場所と謎 */}
          <div className="space-y-4">
            <Field label="現在地（ブース名）" required help="プレイヤーが今いる場所。画面上部に表示されます">
              <TextInput value={stage.location} onChange={(v) => update({ location: v })} placeholder="例: 1号館 2階 栄養学科ブース" />
            </Field>
            <Field label="謎の本文" required>
              <TextArea value={stage.riddle} onChange={(v) => update({ riddle: v })} rows={4} placeholder="謎の文章を入力" />
            </Field>
            <ImageField
              label="謎の画像"
              help="謎文の下に表示します（任意）"
              value={stage.riddleImage}
              onChange={(v) => update({ riddleImage: v })}
              previewShape="wide"
            />
            <Field label="ヒント" help="空のままだと「ヒントを見る」ボタンは表示されません">
              <TextArea value={stage.hint} onChange={(v) => update({ hint: v })} rows={2} placeholder="行き詰まったプレイヤーへのヒント" />
            </Field>
            <Field label="ヒントのリンクURL" help="ヒントに添えるリンク（任意）">
              <TextInput
                type="url"
                value={stage.hintUrl ?? ""}
                onChange={(v) => update({ hintUrl: v.trim() ? v : undefined })}
                placeholder="https://"
              />
            </Field>
          </div>

          {/* 回答 */}
          <div className="space-y-4 rounded-lg border border-fuji/20 bg-washi/60 p-3">
            <Field label="回答形式" required>
              <SelectInput<StageAnswerType>
                value={type}
                onChange={(t) => onChange(withTypeDefaults(stage, t))}
                options={TYPE_OPTIONS}
              />
            </Field>

            {type === "text" && (
              <>
                <Field label="正解" required>
                  <TextInput value={stage.answer} onChange={(v) => update({ answer: v })} placeholder="例: ふじ" />
                </Field>
                <Field label="別解" help="全角/半角・カタカナ/ひらがな・空白の違いは自動で吸収されます">
                  <StringListEditor
                    values={stage.alternateAnswers ?? []}
                    onChange={(values) => update({ alternateAnswers: values.length > 0 ? values : undefined })}
                    placeholder="別の正解"
                    addLabel="別解を追加"
                  />
                </Field>
              </>
            )}

            {(type === "select" || type === "checkbox") && (
              <Field
                label="選択肢"
                required
                help={
                  type === "select"
                    ? `正解となる選択肢を1つ選んでください（${MIN_OPTIONS}〜${MAX_OPTIONS}個）`
                    : `正解となる選択肢をすべてチェックしてください（${MIN_OPTIONS}〜${MAX_OPTIONS}個）`
                }
              >
                <div className="space-y-2">
                  {options.map((opt, i) => {
                    const isCorrect =
                      type === "select" ? stage.correctIndex === i : (stage.correctIndices ?? []).includes(i);
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <label
                          className={`flex flex-shrink-0 cursor-pointer select-none items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-semibold ${
                            isCorrect ? "border-take bg-take-light text-take-deep" : "border-fuji/20 bg-white text-sumi"
                          }`}
                          title="正解にする"
                        >
                          <input
                            type={type === "select" ? "radio" : "checkbox"}
                            name={`${uid}-correct`}
                            checked={isCorrect}
                            onChange={() => (type === "select" ? update({ correctIndex: i }) : toggleCorrectIndex(i))}
                            className="accent-take"
                          />
                          正解
                        </label>
                        <div className="min-w-0 flex-1">
                          <TextInput value={opt} onChange={(v) => setOption(i, v)} placeholder={`選択肢 ${i + 1}`} />
                        </div>
                        <SmallButton tone="ghost" onClick={() => removeOption(i)} disabled={options.length <= MIN_OPTIONS} title="削除" className="px-2">
                          ✕
                        </SmallButton>
                      </div>
                    );
                  })}
                  <SmallButton tone="secondary" onClick={addOption} disabled={options.length >= MAX_OPTIONS}>
                    ＋ 選択肢を追加
                  </SmallButton>
                </div>
              </Field>
            )}

            {type === "multi-input" && (
              <Field label="入力欄" required help="入力欄ごとに、受け入れる答えを複数登録できます。すべての欄が一致すれば正解です">
                <div className="space-y-3">
                  {multiAnswers.map((answers, i) => (
                    <div key={i} className="space-y-3 rounded-lg border border-fuji/20 bg-white p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-fuji-deep">入力欄 {i + 1}</span>
                        <SmallButton tone="ghost" onClick={() => removeInputField(i)} disabled={multiAnswers.length <= 1} title="この入力欄を削除" className="px-2">
                          ✕
                        </SmallButton>
                      </div>
                      <Field label="ラベル" help="入力欄の上に表示する見出し（任意）">
                        <TextInput value={inputLabels[i] ?? ""} onChange={(v) => setInputLabel(i, v)} placeholder={`例: ${i + 1}つ目の答え`} />
                      </Field>
                      <Field label="受け入れる答え" required help="どれか1つに一致すれば正解。表記ゆれは自動で吸収されます">
                        <StringListEditor
                          values={answers.length > 0 ? answers : [""]}
                          onChange={(values) => setMultiAnswers(i, values)}
                          placeholder="答え"
                          addLabel="答えを追加"
                          minItems={1}
                        />
                      </Field>
                    </div>
                  ))}
                  <SmallButton tone="secondary" onClick={addInputField}>
                    ＋ 入力欄を追加
                  </SmallButton>
                </div>
              </Field>
            )}
          </div>

          {/* 正解後 */}
          <div className="space-y-4">
            <Field label="正解後の解説" help="正解画面に表示します（任意）">
              <TextArea value={stage.explanation ?? ""} onChange={(v) => update({ explanation: v.trim() ? v : undefined })} rows={3} placeholder="謎の答えの解説など" />
            </Field>
            <Field label="次の目的地" help={isLast ? "最後の謎では省略可" : "正解後に表示する、次のブースへの案内"}>
              <TextArea value={stage.nextLocationHint} onChange={(v) => update({ nextLocationHint: v })} rows={2} placeholder="例: 3号館1階の受付へ向かおう" />
            </Field>
            <Toggle
              checked={!!stage.nextLocationDetail}
              onChange={(on) => update({ nextLocationDetail: on ? { title: "", body: "" } : undefined })}
              label="補足説明を表示する"
              help="次の目的地画面に、タイトル付きの補足文を添えます"
            />
            {stage.nextLocationDetail && (
              <div className="space-y-3 rounded-lg border border-fuji/20 bg-washi/60 p-3">
                <Field label="補足のタイトル">
                  <TextInput
                    value={stage.nextLocationDetail.title}
                    onChange={(v) => update({ nextLocationDetail: { title: v, body: stage.nextLocationDetail?.body ?? "" } })}
                    placeholder="例: 移動のヒント"
                  />
                </Field>
                <Field label="補足の本文">
                  <TextArea
                    value={stage.nextLocationDetail.body}
                    onChange={(v) => update({ nextLocationDetail: { title: stage.nextLocationDetail?.title ?? "", body: v } })}
                    rows={3}
                    placeholder="例: 渡り廊下を通ると近道です"
                  />
                </Field>
              </div>
            )}
            <Toggle
              checked={!!stage.skipNextLocationScreen}
              onChange={(on) => update({ skipNextLocationScreen: on ? true : undefined })}
              label="次の目的地画面をスキップして直接進む"
              help="ONにすると正解後すぐ次の謎（または戦闘）へ進みます"
            />
          </div>

          {/* BGM */}
          <Field label="BGM" help="この謎を解いている間に流す曲">
            <SelectInput<string>
              value={stage.bgm ?? ""}
              onChange={(v) => update({ bgm: v ? (v as BgmTrackId) : undefined })}
              options={BGM_OPTIONS}
            />
          </Field>
        </div>
      )}
    </section>
  );
}
