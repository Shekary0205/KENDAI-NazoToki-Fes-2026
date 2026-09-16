import { useEditor } from "./editor-context";
import { Field, TextInput, TextArea, SectionCard, StringListEditor, SmallButton, Notice } from "./ui";

/** 基本設定タブ: イベント全体の文言 */
export default function FestivalSettingsForm() {
  const { festival, updateFestival, resetToSample, resetToEmpty, originLabel } = useEditor();

  return (
    <div className="space-y-5">
      <Notice tone="info">
        いま編集しているのは <strong>{originLabel}</strong> です。変更はこの端末に自動保存されます。参加者に届けるには「公開・保存」タブから公開してください。
      </Notice>

      <SectionCard title="イベント名" description="ホーム画面・オープニングに表示されます">
        <Field label="イベント名" required help="例: 藤龍祭 謎解き巡り">
          <TextInput value={festival.title} onChange={(v) => updateFestival({ title: v })} placeholder="藤龍祭 謎解き巡り" />
        </Field>
        <Field label="サブタイトル" help="例: 高崎健康福祉大学 藤龍祭2026">
          <TextInput value={festival.subtitle} onChange={(v) => updateFestival({ subtitle: v })} placeholder="高崎健康福祉大学 藤龍祭" />
        </Field>
        <Field label="主催（フッター表記）">
          <TextInput value={festival.organizer} onChange={(v) => updateFestival({ organizer: v })} placeholder="藤龍祭実行委員会" />
        </Field>
      </SectionCard>

      <SectionCard title="ホーム画面の案内" description="参加者が最初に読む文章です">
        <Field label="紹介文" help="改行はそのまま表示されます">
          <TextArea value={festival.description} onChange={(v) => updateFestival({ description: v })} rows={4} placeholder="藤の花咲く学び舎に、龍が眠る。&#10;ブースを巡って謎を解き…" />
        </Field>
        <Field label="景品・ゴールの案内" help="例: すべてのコースをクリアすると本部テントで景品を受け取れます">
          <TextArea value={festival.prizeInfo} onChange={(v) => updateFestival({ prizeInfo: v })} rows={2} />
        </Field>
        <Field label="注意事項" help="1行ずつ箇条書きで表示されます">
          <StringListEditor
            values={festival.rules}
            onChange={(rules) => updateFestival({ rules })}
            placeholder="例: 景品を受け取る際は実際の画面を見せてください"
            addLabel="注意事項を追加"
          />
        </Field>
      </SectionCard>

      <SectionCard title="全コースクリア画面" description="すべてのコースをクリアした参加者に表示されます">
        <Field label="案内文" help="例: 本部テントでこの画面を提示して景品を受け取ってください">
          <TextArea value={festival.allClearMessage} onChange={(v) => updateFestival({ allClearMessage: v })} rows={3} />
        </Field>
      </SectionCard>

      <SectionCard title="下書きの初期化" tone="shu" description="現在の下書きを捨てて作り直します（公開済みデータには影響しません）">
        <div className="flex flex-wrap gap-2">
          <SmallButton
            tone="secondary"
            onClick={() => {
              if (window.confirm("現在の下書きをサンプルの内容で置き換えます。よろしいですか？")) resetToSample();
            }}
          >
            サンプルから始める
          </SmallButton>
          <SmallButton
            tone="danger"
            onClick={() => {
              if (window.confirm("現在の下書きをすべて消して空にします。よろしいですか？")) resetToEmpty();
            }}
          >
            空にする
          </SmallButton>
        </div>
      </SectionCard>
    </div>
  );
}
