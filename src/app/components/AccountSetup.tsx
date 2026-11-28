import { useState, type FormEvent } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import JpScene from "./jp/JpScene";
import { DragonSilhouette } from "./jp/motifs";
import type { FestivalConfig } from "../data/festival-types";
import {
  generateParticipantId,
  saveParticipantAccount,
  setClearedCoursesLocally,
} from "../data/progress";
import {
  registerAccountToServer,
  verifyAccountLogin,
  fetchClearedCoursesFromServer,
} from "../utils/supabase";

interface AccountSetupProps {
  festival: FestivalConfig;
  onComplete: () => void;
}

type Mode = "signup" | "restore";

/** 参加登録（ニックネーム）／ 引き継ぎ（コード + ニックネーム） */
export default function AccountSetup({ festival, onComplete }: AccountSetupProps) {
  const [mode, setMode] = useState<Mode>("signup");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [issuedCode, setIssuedCode] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nm = name.trim();
    if (!nm || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    if (mode === "signup") {
      const participantId = generateParticipantId();
      await registerAccountToServer(participantId, nm);
      saveParticipantAccount(participantId, nm);
      setIssuedCode(participantId);
      setSubmitting(false);
      return;
    }

    const cd = code.trim().toUpperCase();
    if (!cd) {
      setSubmitting(false);
      return;
    }
    const result = await verifyAccountLogin(cd, nm);
    if (result === "error") {
      setSubmitting(false);
      setErrorMessage("サーバーに接続できませんでした。電波の良い場所でもう一度お試しください。");
      return;
    }
    if (result === "not-found") {
      setSubmitting(false);
      setErrorMessage("該当する参加者が見つかりません。引き継ぎコードとニックネームを確認してください。");
      return;
    }
    saveParticipantAccount(cd, nm);
    const cleared = await fetchClearedCoursesFromServer(cd);
    if (cleared) setClearedCoursesLocally(cleared);
    onComplete();
  };

  return (
    <JpScene variant="washi" wisteria petals center>
      <div className="w-full max-w-md space-y-6 px-4 py-12">
        <div className="text-center space-y-2">
          <DragonSilhouette className="mx-auto w-40 text-fuji/50" />
          <p className="font-brush text-5xl text-fuji-deep tracking-[0.15em]">藤龍祭</p>
          <h1 className="font-mincho text-xl font-bold text-ink">{festival.title}</h1>
          <p className="text-sm text-sumi">{festival.subtitle}</p>
        </div>

        <div className="jp-frame overflow-hidden rounded-xl bg-white/90">
          {issuedCode ? (
            <div className="space-y-5 p-6 text-center">
              <h2 className="font-mincho text-xl font-bold text-ink">ようこそ、{name.trim()} さん</h2>
              <p className="text-sm text-sumi">
                あなたの引き継ぎコードです。<br />
                別の端末で続きから遊ぶときに使えます。
              </p>
              <p className="rounded-lg border border-kin/50 bg-kin-light py-3 font-mono text-2xl font-bold tracking-[0.2em] text-kin-deep">
                {issuedCode}
              </p>
              <p className="text-xs text-sumi/70">ホーム画面でもいつでも確認できます</p>
              <Button
                onClick={onComplete}
                className="h-14 w-full bg-gradient-to-r from-fuji to-fuji-deep font-mincho text-lg tracking-widest text-washi"
              >
                旅に出る
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 border-b border-fuji/20">
                <button
                  type="button"
                  onClick={() => { setMode("signup"); setErrorMessage(null); }}
                  className={`py-3 text-base font-semibold transition-colors ${
                    mode === "signup" ? "bg-fuji-light text-fuji-deep border-b-2 border-fuji" : "text-sumi/70 hover:bg-washi-dark"
                  }`}
                >
                  はじめて参加
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("restore"); setErrorMessage(null); }}
                  className={`py-3 text-base font-semibold transition-colors ${
                    mode === "restore" ? "bg-take-light text-take-deep border-b-2 border-take" : "text-sumi/70 hover:bg-washi-dark"
                  }`}
                >
                  引き継ぎ
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-6">
                <p className="text-center text-sm text-sumi">
                  {mode === "signup"
                    ? "ニックネームを決めて謎解きを始めよう"
                    : "引き継ぎコードとニックネームで進行状況を呼び出します"}
                </p>

                {mode === "restore" && (
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-ink">引き継ぎコード</label>
                    <Input
                      type="text"
                      value={code}
                      onChange={(e) => { setCode(e.target.value); setErrorMessage(null); }}
                      placeholder="例: AB3D-K7QW"
                      className="h-12 text-lg font-mono tracking-widest uppercase"
                      autoCapitalize="characters"
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-ink">ニックネーム</label>
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => { setName(e.target.value); setErrorMessage(null); }}
                    placeholder="例: たつのこ"
                    className="h-12 text-lg"
                    maxLength={20}
                    required
                  />
                  {mode === "restore" && (
                    <p className="text-xs text-sumi/70">登録時と同じニックネームを入力してください</p>
                  )}
                </div>

                {errorMessage && (
                  <p className="rounded-md border border-shu/40 bg-shu-light p-3 text-sm font-semibold text-shu-deep">
                    {errorMessage}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={!name.trim() || (mode === "restore" && !code.trim()) || submitting}
                  className={`h-14 w-full font-mincho text-lg tracking-widest text-washi ${
                    mode === "signup"
                      ? "bg-gradient-to-r from-fuji to-fuji-deep"
                      : "bg-gradient-to-r from-take to-take-deep"
                  }`}
                >
                  {submitting ? "少々お待ちを…" : mode === "signup" ? "はじめる" : "呼び出す"}
                </Button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-xs text-sumi/60">
          入力された情報はイベント参加者の集計にのみ使用します
        </p>
      </div>
    </JpScene>
  );
}
