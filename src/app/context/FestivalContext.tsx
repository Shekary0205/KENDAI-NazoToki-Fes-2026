import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { FestivalConfig } from "../data/festival-types";
import {
  getFestival,
  getFestivalSource,
  loadFestivalForPlay,
  type FestivalSource,
} from "../data/festival-store";

interface FestivalContextValue {
  festival: FestivalConfig;
  source: FestivalSource;
  loading: boolean;
  reload: () => Promise<void>;
}

const FestivalContext = createContext<FestivalContextValue | null>(null);

/** プレイ用の謎解きデータを読み込み、配下に提供する */
export function FestivalProvider({ children }: { children: ReactNode }) {
  const [festival, setFestival] = useState<FestivalConfig>(() => getFestival());
  const [source, setSource] = useState<FestivalSource>(() => getFestivalSource());
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const result = await loadFestivalForPlay();
      setFestival(result.festival);
      setSource(result.source);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <FestivalContext.Provider value={{ festival, source, loading, reload }}>
      {children}
    </FestivalContext.Provider>
  );
}

export function useFestival(): FestivalContextValue {
  const ctx = useContext(FestivalContext);
  if (!ctx) throw new Error("useFestival must be used within FestivalProvider");
  return ctx;
}
