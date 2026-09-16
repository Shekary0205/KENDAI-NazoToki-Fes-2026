/**
 * 作成画面の状態管理（下書きの編集・自動保存・検証）
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CourseData, FestivalConfig, ValidationIssue } from "../data/festival-types";
import {
  createEmptyCourse,
  createEmptyFestival,
  loadDraft,
  newId,
  normalizeFestival,
  saveDraft,
  validateFestival,
} from "../data/festival-store";
import { DEFAULT_FESTIVAL } from "../data/default-festival";
import { fetchPublishedFestival } from "../utils/supabase";

export type DraftOrigin = "draft" | "server" | "sample" | "empty" | "import";

interface EditorContextValue {
  festival: FestivalConfig;
  /** 下書きの出どころ（初期化時の情報表示用） */
  origin: DraftOrigin;
  originLabel: string;
  initializing: boolean;
  issues: ValidationIssue[];
  errorCount: number;
  warningCount: number;
  savedAt: string | null;
  saveFailed: boolean;
  /** 別のタブで下書きが更新された（このタブの自動保存は一時停止中） */
  externalUpdate: boolean;
  /** 別のタブの下書きを読み込む */
  adoptExternalDraft: () => void;
  /** このタブの内容で上書きを続ける */
  keepLocalDraft: () => void;
  selectedCourseId: string | null;
  selectCourse: (id: string | null) => void;
  /** 全体の一部を更新 */
  updateFestival: (patch: Partial<FestivalConfig>) => void;
  /** 下書き全体を置き換える */
  replaceFestival: (festival: FestivalConfig, label: string) => void;
  updateCourse: (courseId: string, updater: (course: CourseData) => CourseData) => void;
  addCourse: () => void;
  duplicateCourse: (courseId: string) => void;
  removeCourse: (courseId: string) => void;
  moveCourse: (courseId: string, direction: -1 | 1) => void;
  resetToSample: () => void;
  resetToEmpty: () => void;
}

const EditorContext = createContext<EditorContextValue | null>(null);

const ORIGIN_LABEL: Record<DraftOrigin, string> = {
  draft: "この端末の下書き",
  server: "サーバーの公開データ",
  sample: "サンプル",
  empty: "空のデータ",
  import: "読み込んだデータ",
};

export function EditorProvider({ children }: { children: ReactNode }) {
  const [festival, setFestivalState] = useState<FestivalConfig>(() => loadDraft() ?? createEmptyFestival());
  const [origin, setOrigin] = useState<DraftOrigin>(() => (loadDraft() ? "draft" : "empty"));
  const [originLabel, setOriginLabel] = useState<string>(() => (loadDraft() ? ORIGIN_LABEL.draft : ORIGIN_LABEL.empty));
  const [initializing, setInitializing] = useState<boolean>(() => !loadDraft());
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [externalUpdate, setExternalUpdate] = useState(false);
  const externalUpdateRef = useRef(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(
    () => loadDraft()?.courses[0]?.id ?? null
  );
  const dirtyRef = useRef(false);
  const saveTimer = useRef<number | null>(null);

  // 下書きが無ければ、公開中データ → サンプル の順で初期化
  useEffect(() => {
    if (!initializing) return;
    let cancelled = false;
    (async () => {
      const result = await fetchPublishedFestival(festival.id);
      if (cancelled) return;
      if (result.status === "ok") {
        const data = normalizeFestival(result.data);
        setFestivalState(data);
        setSelectedCourseId(data.courses[0]?.id ?? null);
        setOrigin("server");
        setOriginLabel(ORIGIN_LABEL.server);
      } else {
        const sample = normalizeFestival(DEFAULT_FESTIVAL);
        setFestivalState(sample);
        setSelectedCourseId(sample.courses[0]?.id ?? null);
        setOrigin("sample");
        setOriginLabel(ORIGIN_LABEL.sample);
      }
      setInitializing(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 別タブ（テストプレイから戻った作成画面など）が下書きを書き換えたら、上書きを止めて知らせる
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "festivalDraft" || e.storageArea !== localStorage) return;
      externalUpdateRef.current = true;
      setExternalUpdate(true);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // 自動保存（変更から 600ms 後）
  useEffect(() => {
    if (initializing) return;
    if (!dirtyRef.current) return;
    if (externalUpdateRef.current) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      const ok = saveDraft(festival);
      setSaveFailed(!ok);
      if (ok) setSavedAt(new Date().toLocaleTimeString("ja-JP"));
      dirtyRef.current = false;
    }, 600);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [festival, initializing]);

  // ページ離脱時に未保存があれば即保存
  useEffect(() => {
    const flush = () => {
      if (dirtyRef.current && !externalUpdateRef.current) {
        saveDraft(festival);
        dirtyRef.current = false;
      }
    };
    window.addEventListener("beforeunload", flush);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      window.removeEventListener("pagehide", flush);
    };
  }, [festival]);

  const setFestival = useCallback((updater: (prev: FestivalConfig) => FestivalConfig) => {
    dirtyRef.current = true;
    setFestivalState((prev) => updater(prev));
  }, []);

  const updateFestival = useCallback(
    (patch: Partial<FestivalConfig>) => setFestival((prev) => ({ ...prev, ...patch })),
    [setFestival]
  );

  const replaceFestival = useCallback(
    (next: FestivalConfig, label: string) => {
      const normalized = normalizeFestival(next);
      setFestival(() => normalized);
      setSelectedCourseId(normalized.courses[0]?.id ?? null);
      setOrigin("import");
      setOriginLabel(label);
    },
    [setFestival]
  );

  const updateCourse = useCallback(
    (courseId: string, updater: (course: CourseData) => CourseData) =>
      setFestival((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === courseId ? updater(c) : c)),
      })),
    [setFestival]
  );

  const addCourse = useCallback(() => {
    let created: CourseData | null = null;
    setFestival((prev) => {
      created = createEmptyCourse(prev.courses.length + 1);
      return { ...prev, courses: [...prev.courses, created] };
    });
    // setFestival は同期的に updater を走らせないため、次のティックで選択
    window.setTimeout(() => {
      if (created) setSelectedCourseId(created.id);
    }, 0);
  }, [setFestival]);

  const duplicateCourse = useCallback(
    (courseId: string) => {
      const copyId = newId("course");
      setFestival((prev) => {
        const idx = prev.courses.findIndex((c) => c.id === courseId);
        if (idx < 0) return prev;
        const src = prev.courses[idx];
        const copy: CourseData = JSON.parse(JSON.stringify(src));
        copy.id = copyId;
        copy.name = `${src.name}（コピー）`;
        const courses = [...prev.courses];
        courses.splice(idx + 1, 0, copy);
        return { ...prev, courses };
      });
      window.setTimeout(() => setSelectedCourseId(copyId), 0);
    },
    [setFestival]
  );

  const removeCourse = useCallback(
    (courseId: string) => {
      setFestival((prev) => {
        const courses = prev.courses.filter((c) => c.id !== courseId);
        return { ...prev, courses };
      });
      setSelectedCourseId((current) => (current === courseId ? null : current));
    },
    [setFestival]
  );

  const moveCourse = useCallback(
    (courseId: string, direction: -1 | 1) =>
      setFestival((prev) => {
        const idx = prev.courses.findIndex((c) => c.id === courseId);
        const target = idx + direction;
        if (idx < 0 || target < 0 || target >= prev.courses.length) return prev;
        const courses = [...prev.courses];
        [courses[idx], courses[target]] = [courses[target], courses[idx]];
        return { ...prev, courses };
      }),
    [setFestival]
  );

  const resetToSample = useCallback(() => {
    const sample = normalizeFestival(DEFAULT_FESTIVAL);
    setFestival(() => sample);
    setSelectedCourseId(sample.courses[0]?.id ?? null);
    setOrigin("sample");
    setOriginLabel(ORIGIN_LABEL.sample);
  }, [setFestival]);

  const resetToEmpty = useCallback(() => {
    const empty = createEmptyFestival();
    setFestival(() => empty);
    setSelectedCourseId(null);
    setOrigin("empty");
    setOriginLabel(ORIGIN_LABEL.empty);
  }, [setFestival]);

  const adoptExternalDraft = useCallback(() => {
    const latest = loadDraft();
    externalUpdateRef.current = false;
    setExternalUpdate(false);
    if (latest) {
      dirtyRef.current = false;
      setFestivalState(latest);
      setSelectedCourseId((current) =>
        current && latest.courses.some((c) => c.id === current) ? current : latest.courses[0]?.id ?? null
      );
      setOrigin("draft");
      setOriginLabel(ORIGIN_LABEL.draft);
    }
  }, []);

  const keepLocalDraft = useCallback(() => {
    externalUpdateRef.current = false;
    setExternalUpdate(false);
    dirtyRef.current = true;
    // 依存配列の festival が変わらなくても保存されるよう即時保存する
    const ok = saveDraft(festival);
    setSaveFailed(!ok);
    if (ok) setSavedAt(new Date().toLocaleTimeString("ja-JP"));
    dirtyRef.current = false;
  }, [festival]);

  const issues = useMemo(() => validateFestival(festival), [festival]);
  const errorCount = useMemo(() => issues.filter((i) => i.level === "error").length, [issues]);
  const warningCount = issues.length - errorCount;

  // 選択中コースが消えていたら先頭を選ぶ
  useEffect(() => {
    if (selectedCourseId && !festival.courses.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId(festival.courses[0]?.id ?? null);
    }
  }, [festival.courses, selectedCourseId]);

  const value: EditorContextValue = {
    festival,
    origin,
    originLabel,
    initializing,
    issues,
    errorCount,
    warningCount,
    savedAt,
    saveFailed,
    externalUpdate,
    adoptExternalDraft,
    keepLocalDraft,
    selectedCourseId,
    selectCourse: setSelectedCourseId,
    updateFestival,
    replaceFestival,
    updateCourse,
    addCourse,
    duplicateCourse,
    removeCourse,
    moveCourse,
    resetToSample,
    resetToEmpty,
  };

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor(): EditorContextValue {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used within EditorProvider");
  return ctx;
}
