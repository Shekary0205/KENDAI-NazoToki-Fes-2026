import { useState, type ReactNode, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { EDITOR_PASSWORD } from "./editor-config";
import { TextInput, SmallButton, Notice } from "./ui";

const KEY = "editorUnlocked";

/** 作成画面の簡易ロック */
export default function EditorGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  });
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);

  if (unlocked) return <>{children}</>;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (input === EDITOR_PASSWORD) {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {
        // 保存できなくても今回の表示は続ける
      }
      setUnlocked(true);
    } else {
      setError(true);
      window.setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="min-h-screen washi-texture flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-xl border border-fuji/30 bg-white/90 p-6 shadow-xl jp-frame">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-fuji-light text-fuji-deep">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-mincho text-2xl font-bold text-ink">謎解き作成画面</h1>
          <p className="text-sm text-sumi/80">実行委員会用の画面です。パスワードを入力してください。</p>
        </div>
        <TextInput type="password" value={input} onChange={setInput} placeholder="パスワード" />
        {error && <Notice tone="error">パスワードが違います</Notice>}
        <SmallButton type="submit" tone="primary" className="w-full justify-center py-2.5" disabled={!input}>
          入る
        </SmallButton>
        <a href="/" className="block text-center text-xs text-sumi/70 underline">
          参加者画面へ戻る
        </a>
      </form>
    </div>
  );
}
