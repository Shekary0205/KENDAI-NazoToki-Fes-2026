import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

import type { BgmTrackId } from "../data/festival-types";

export type BgmTrack = BgmTrackId;

/** 作成画面で表示するBGMの名称 */
export const BGM_TRACK_LABELS: Record<BgmTrack, string> = {
  gym: "館内（コース選択）",
  field: "森（謎解き中・標準）",
  cave: "洞窟",
  mansion: "屋敷",
  lastRoad: "最後の道",
  trainer: "敵が現れた",
  battle: "戦闘（標準）",
  wildBattle: "戦闘（野生）",
  trainerBattle: "戦闘（トレーナー）",
  finalBattle: "戦闘（ボス）",
  victory: "勝利",
};

interface BgmContextValue {
  isPlaying: boolean;
  currentTrack: BgmTrack;
  toggleBgm: () => void;
  switchTrack: (track: BgmTrack) => void;
}

const BgmContext = createContext<BgmContextValue | null>(null);

/**
 * BGM は現在なし。
 * 以前は試験的に市販 BGM の音源ファイルを置いていたが、権利の都合でリポジトリから削除した。
 * 画面側の呼び出し（switchTrack など）はそのまま使えるよう、曲の切り替えは状態だけを記録する。
 * 自作・フリー音源を用意したら、ここで曲ごとの URL を持たせて再生処理を戻す。
 */
export const BGM_AVAILABLE = false;

export function BgmProvider({ children }: { children: ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<BgmTrack>("gym");

  const toggleBgm = useCallback(() => {}, []);

  const switchTrack = useCallback((track: BgmTrack) => {
    setCurrentTrack(track);
  }, []);

  return (
    <BgmContext.Provider value={{ isPlaying: false, currentTrack, toggleBgm, switchTrack }}>
      {children}
    </BgmContext.Provider>
  );
}

export function useBgm() {
  const ctx = useContext(BgmContext);
  if (!ctx) throw new Error("useBgm must be used within BgmProvider");
  return ctx;
}
