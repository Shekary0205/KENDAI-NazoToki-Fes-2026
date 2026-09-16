import { useMemo } from "react";
import type { BattleData, CourseData, StageData } from "../data/festival-types";
import { COURSE_COLORS } from "../data/festival-types";
import { createEmptyBattle, createEmptyStage } from "../data/festival-store";
import { COURSE_PALETTES } from "../theme/palette";
import { useEditor } from "./editor-context";
import { COURSE_EMOJI_SUGGESTIONS } from "./editor-config";
import { Field, TextInput, TextArea, SectionCard, SmallButton, EmojiPicker, Notice } from "./ui";
import StageEditor from "./StageEditor";
import BattleEditor from "./BattleEditor";

interface CourseEditorProps {
  course: CourseData;
}

/** ステージ番号の付け替えに合わせて戦闘の発生タイミングを追従させる */
const remapBattles = (battles: BattleData[], mapping: Map<number, number>): BattleData[] =>
  battles.map((b) => ({ ...b, afterStageId: mapping.get(b.afterStageId) ?? b.afterStageId }));

export default function CourseEditor({ course }: CourseEditorProps) {
  const { updateCourse, removeCourse, duplicateCourse, issues } = useEditor();
  const update = (updater: (c: CourseData) => CourseData) => updateCourse(course.id, updater);

  const courseIssues = useMemo(() => issues.filter((i) => i.courseId === course.id), [issues, course.id]);
  const courseLevelIssues = courseIssues.filter((i) => i.stageId === undefined && i.battleId === undefined);

  // ===== 謎の操作 =====
  const setStage = (index: number, stage: StageData) =>
    update((c) => ({ ...c, stages: c.stages.map((s, i) => (i === index ? stage : s)) }));

  const addStage = () =>
    update((c) => ({ ...c, stages: [...c.stages, createEmptyStage(c.stages.length + 1)] }));

  const removeStage = (index: number) =>
    update((c) => {
      const removedId = c.stages[index].id;
      const attached = c.battles.filter((b) => b.afterStageId === removedId);
      if (attached.length > 0) {
        const ok = window.confirm(
          `この謎の後に設定された戦闘（${attached.map((b) => b.enemyName || "名前未設定").join("、")}）も削除されます。よろしいですか？`
        );
        if (!ok) return c;
      }
      const remaining = c.stages.filter((_, i) => i !== index);
      const mapping = new Map<number, number>();
      remaining.forEach((s, i) => mapping.set(s.id, i + 1));
      const stages = remaining.map((s, i) => ({ ...s, id: i + 1 }));
      const battles = remapBattles(
        c.battles.filter((b) => b.afterStageId !== removedId),
        mapping
      );
      return { ...c, stages, battles };
    });

  const moveStage = (index: number, direction: -1 | 1) =>
    update((c) => {
      const target = index + direction;
      if (target < 0 || target >= c.stages.length) return c;
      const reordered = [...c.stages];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      const mapping = new Map<number, number>();
      reordered.forEach((s, i) => mapping.set(s.id, i + 1));
      const stages = reordered.map((s, i) => ({ ...s, id: i + 1 }));
      return { ...c, stages, battles: remapBattles(c.battles, mapping) };
    });

  const duplicateStage = (index: number) =>
    update((c) => {
      const copy: StageData = JSON.parse(JSON.stringify(c.stages[index]));
      const reordered = [...c.stages];
      reordered.splice(index + 1, 0, { ...copy, id: -1 });
      const mapping = new Map<number, number>();
      reordered.forEach((s, i) => {
        if (s.id !== -1) mapping.set(s.id, i + 1);
      });
      const stages = reordered.map((s, i) => ({ ...s, id: i + 1 }));
      return { ...c, stages, battles: remapBattles(c.battles, mapping) };
    });

  // ===== 戦闘の操作 =====
  const setBattle = (index: number, battle: BattleData) =>
    update((c) => ({ ...c, battles: c.battles.map((b, i) => (i === index ? battle : b)) }));

  const addBattle = () =>
    update((c) => {
      const nextId = c.battles.reduce((m, b) => Math.max(m, b.id), 0) + 1;
      const used = new Set(c.battles.map((b) => b.afterStageId));
      const lastFree = [...c.stages].reverse().find((s) => !used.has(s.id));
      const afterStageId = lastFree?.id ?? c.stages[c.stages.length - 1]?.id ?? 1;
      return { ...c, battles: [...c.battles, createEmptyBattle(nextId, afterStageId)] };
    });

  const removeBattle = (index: number) =>
    update((c) => ({ ...c, battles: c.battles.filter((_, i) => i !== index) }));

  const duplicateBattle = (index: number) =>
    update((c) => {
      const nextId = c.battles.reduce((m, b) => Math.max(m, b.id), 0) + 1;
      const copy: BattleData = JSON.parse(JSON.stringify(c.battles[index]));
      copy.id = nextId;
      copy.enemyName = `${copy.enemyName}（コピー）`;
      const battles = [...c.battles];
      battles.splice(index + 1, 0, copy);
      return { ...c, battles };
    });

  const battleAfterStage = new Set(course.battles.map((b) => b.afterStageId));
  const palette = COURSE_PALETTES[course.color];

  return (
    <div className="space-y-6">
      {courseLevelIssues.length > 0 && (
        <div className="space-y-1">
          {courseLevelIssues.map((i, idx) => (
            <Notice key={idx} tone={i.level === "error" ? "error" : "warn"}>
              {i.message}
            </Notice>
          ))}
        </div>
      )}

      <SectionCard
        title="コースの基本情報"
        description="コース選択画面に表示されます"
        actions={
          <>
            <SmallButton tone="secondary" onClick={() => duplicateCourse(course.id)}>
              複製
            </SmallButton>
            <SmallButton
              tone="danger"
              onClick={() => {
                if (window.confirm(`コース「${course.name || "名前未設定"}」を削除します。よろしいですか？`)) {
                  removeCourse(course.id);
                }
              }}
            >
              削除
            </SmallButton>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="コース名" required help="例: 藤の道">
            <TextInput value={course.name} onChange={(v) => update((c) => ({ ...c, name: v }))} placeholder="藤の道" />
          </Field>
          <Field label="エリア・場所" help="例: 模擬店エリア〜中庭">
            <TextInput value={course.area} onChange={(v) => update((c) => ({ ...c, area: v }))} placeholder="模擬店エリア〜中庭" />
          </Field>
        </div>
        <Field label="紹介文" help="コース選択画面のカードに表示されます">
          <TextArea value={course.description ?? ""} onChange={(v) => update((c) => ({ ...c, description: v || undefined }))} rows={2} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="アイコン">
            <EmojiPicker value={course.icon} onChange={(v) => update((c) => ({ ...c, icon: v }))} suggestions={COURSE_EMOJI_SUGGESTIONS} />
          </Field>
          <Field label="テーマカラー">
            <div className="flex flex-wrap gap-2">
              {COURSE_COLORS.map((color) => {
                const p = COURSE_PALETTES[color];
                const selected = course.color === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => update((c) => ({ ...c, color }))}
                    className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm transition-colors ${
                      selected ? "border-ink bg-washi-dark font-semibold" : "border-fuji/20 bg-white hover:bg-washi-dark"
                    }`}
                  >
                    <span className="inline-block h-4 w-4 rounded-full border border-black/10" style={{ background: p.swatch }} />
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className={`mt-2 rounded-md border px-3 py-2 text-sm ${palette.headerBg} ${palette.border} ${palette.text}`}>
              {course.icon} {course.name || "コース名"} — 見た目のプレビュー
            </div>
          </Field>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="参加パスワード" help="設定すると、コースに入る前にパスワード入力を求めます（空欄なら誰でも参加可）">
            <TextInput value={course.unlockPassword ?? ""} onChange={(v) => update((c) => ({ ...c, unlockPassword: v || undefined }))} placeholder="（任意）" />
          </Field>
          <Field label="クリア時のメッセージ" help="コースクリア画面に表示されます">
            <TextArea value={course.completionMessage ?? ""} onChange={(v) => update((c) => ({ ...c, completionMessage: v || undefined }))} rows={2} />
          </Field>
        </div>
      </SectionCard>

      {/* 謎解き */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-mincho text-lg font-bold text-ink">📜 謎解き（{course.stages.length}問）</h3>
          <SmallButton tone="primary" onClick={addStage}>
            ＋ 謎を追加
          </SmallButton>
        </div>
        <p className="text-xs text-sumi/80">
          上から順に出題されます。各謎の「次の目的地」で参加者を次のブースへ案内します。
        </p>
        {course.stages.map((stage, index) => (
          <StageEditor
            key={`${course.id}-stage-${index}`}
            stage={stage}
            index={index}
            total={course.stages.length}
            onChange={(s) => setStage(index, s)}
            onRemove={() => removeStage(index)}
            onMove={(dir) => moveStage(index, dir)}
            onDuplicate={() => duplicateStage(index)}
            hasBattleAfter={battleAfterStage.has(stage.id)}
            issues={courseIssues.filter((i) => i.stageId === stage.id && i.battleId === undefined)}
            defaultOpen={course.stages.length <= 3}
          />
        ))}
        <div className="flex justify-center">
          <SmallButton tone="secondary" onClick={addStage}>
            ＋ 謎を追加
          </SmallButton>
        </div>
      </div>

      {/* 戦闘 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-mincho text-lg font-bold text-ink">⚔️ 戦闘パート（{course.battles.length}件）</h3>
          <SmallButton tone="primary" onClick={addBattle} disabled={course.stages.length === 0}>
            ＋ 戦闘を追加
          </SmallButton>
        </div>
        <p className="text-xs text-sumi/80">
          指定した謎をクリアした直後にクイズバトルが始まります。最後の謎の後に置くとボス戦になり、勝利でコースクリアです。戦闘が無い場合は最後の謎の正解でクリアになります。
        </p>
        {course.battles.length === 0 && (
          <div className="rounded-lg border border-dashed border-fuji/30 bg-white/60 p-6 text-center text-sm text-sumi/70">
            戦闘パートはまだありません
          </div>
        )}
        {course.battles.map((battle, index) => (
          <BattleEditor
            key={`${course.id}-battle-${battle.id}`}
            battle={battle}
            index={index}
            stages={course.stages}
            onChange={(b) => setBattle(index, b)}
            onRemove={() => removeBattle(index)}
            onDuplicate={() => duplicateBattle(index)}
            issues={courseIssues.filter((i) => i.battleId === battle.id)}
            defaultOpen={course.battles.length <= 2}
          />
        ))}
      </div>
    </div>
  );
}
