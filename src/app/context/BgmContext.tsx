import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export type BgmTrack = "gym" | "field" | "cave" | "mansion" | "lastRoad" | "trainer" | "battle" | "wildBattle" | "trainerBattle" | "finalBattle" | "victory";

// 試しに設定していた市販BGMの音源はリポジトリから削除済み。
// 自作の音源を用意するまでは、BGM の再生は行わない（画面側の呼び出しはそのまま動く）。
export const BGM_AVAILABLE = false;

interface BgmContextValue {
  isPlaying: boolean;
  currentTrack: BgmTrack;
  toggleBgm: () => void;
  switchTrack: (track: BgmTrack) => void;
}

const BgmContext = createContext<BgmContextValue | null>(null);

export function BgmProvider({ children }: { children: ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<BgmTrack>("gym");

  const toggleBgm = useCallback(() => {}, []);
  const switchTrack = useCallback((track: BgmTrack) => setCurrentTrack(track), []);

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
