/**
 * 画像入力欄
 *
 * 「アップロード」「URL」「同梱画像」の3通りで画像を指定できる。
 * アップロードした画像は canvas で IMAGE_MAX_EDGE px 以内に縮小し、data URL として保持する。
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ImagePlus, Link2, Images, Loader2, X } from "lucide-react";

import { Field, Notice, SmallButton, TextInput } from "./ui";
import { BUNDLED_IMAGES, IMAGE_MAX_EDGE } from "./editor-config";

export interface ImageFieldProps {
  label: string;
  help?: string;
  /** 画像の URL または data URL */
  value?: string;
  onChange: (value: string | undefined) => void;
  /** プレビューの形（既定 "square"） */
  previewShape?: "square" | "circle" | "wide";
}

type InputMode = "upload" | "url" | "bundled";

/** data URL としてこのサイズ（文字数）を超えたら「大きすぎる可能性」を警告する */
const DATA_URL_WARN_BYTES = 400 * 1024;

const MODE_TABS: Array<{ mode: InputMode; label: string; Icon: typeof ImagePlus }> = [
  { mode: "upload", label: "アップロード", Icon: ImagePlus },
  { mode: "url", label: "URL", Icon: Link2 },
  { mode: "bundled", label: "同梱画像", Icon: Images },
];

const isDataUrl = (v: string | undefined): v is string => !!v && v.startsWith("data:");
const isBundled = (v: string | undefined): boolean => !!v && BUNDLED_IMAGES.some((b) => b.path === v);

const detectMode = (value: string | undefined): InputMode => {
  if (isDataUrl(value)) return "upload";
  if (isBundled(value)) return "bundled";
  if (value) return "url";
  return "upload";
};

const formatKb = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
};

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("ファイルを読み込めませんでした"));
    reader.readAsDataURL(file);
  });

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("画像として読み込めませんでした（対応していない形式の可能性があります）"));
    img.src = src;
  });

/** 画像ファイルを長辺 IMAGE_MAX_EDGE px 以内に縮小して data URL にする */
async function shrinkImageFile(file: File): Promise<string> {
  const original = await readFileAsDataUrl(file);
  const img = await loadImage(original);
  const w0 = img.naturalWidth || img.width;
  const h0 = img.naturalHeight || img.height;
  if (!w0 || !h0) throw new Error("画像のサイズを取得できませんでした");

  const scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("この端末では画像の変換に対応していません");
  ctx.drawImage(img, 0, 0, w, h);

  // 透過の可能性がある形式は PNG のまま、それ以外は JPEG で軽量化する
  const keepAlpha = /^image\/(png|gif|webp)$/i.test(file.type);
  const converted = keepAlpha ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.85);

  // 縮小不要で、変換後のほうが大きくなってしまう場合は元データを使う
  if (scale >= 1 && keepAlpha && original.length <= converted.length) return original;
  return converted;
}

export default function ImageField({ label, help, value, onChange, previewShape = "square" }: ImageFieldProps) {
  const [mode, setMode] = useState<InputMode>(() => detectMode(value));
  const [urlDraft, setUrlDraft] = useState<string>(() => (value && !isDataUrl(value) ? value : ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  // 非同期変換の完了時は、最新の onChange（＝最新の親 state を閉じ込めたもの）を呼ぶ
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // 外部から value が変わったときに URL 欄とプレビュー状態を同期する
  useEffect(() => {
    setBroken(false);
    if (!isDataUrl(value)) setUrlDraft(value ?? "");
  }, [value]);

  const commitUrl = () => {
    const next = urlDraft.trim();
    if ((value ?? "") === next) return;
    onChange(next ? next : undefined);
  };

  const handleUrlKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitUrl();
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("画像ファイルを選んでください");
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await shrinkImageFile(file);
      onChangeRef.current(dataUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "画像の変換に失敗しました");
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const previewClass =
    previewShape === "circle"
      ? "h-24 w-24 rounded-full object-cover"
      : previewShape === "wide"
      ? "w-full max-h-40 rounded-lg object-contain"
      : "h-24 w-24 rounded-lg object-cover";

  const sizeBytes = isDataUrl(value) ? value.length : 0;
  const tooLarge = sizeBytes > DATA_URL_WARN_BYTES;

  const sourceLabel = isDataUrl(value)
    ? `アップロード画像（保存サイズ 約 ${formatKb(sizeBytes)}）`
    : isBundled(value)
    ? `同梱画像: ${BUNDLED_IMAGES.find((b) => b.path === value)?.label ?? ""}`
    : "外部URL";

  return (
    <Field label={label} help={help}>
      <div className="space-y-3 rounded-lg border border-fuji/20 bg-washi/60 p-3">
        {/* 現在の画像 */}
        {value && (
          <div className="space-y-2">
            <div className={`flex ${previewShape === "wide" ? "flex-col" : "flex-row"} items-start gap-3`}>
              <div className={`overflow-hidden bg-washi-dark ${previewShape === "wide" ? "w-full rounded-lg" : previewShape === "circle" ? "rounded-full" : "rounded-lg"}`}>
                {broken ? (
                  <div className={`${previewClass} flex items-center justify-center text-xs text-sumi/70`}>読込不可</div>
                ) : (
                  <img src={value} alt="" className={previewClass} onError={() => setBroken(true)} />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="break-all text-xs text-sumi/80">{sourceLabel}</p>
                {!isDataUrl(value) && <p className="break-all text-xs text-sumi/60">{value}</p>}
                <SmallButton tone="danger" onClick={() => onChange(undefined)} title="画像を外す">
                  <X size={14} /> 画像を外す
                </SmallButton>
              </div>
            </div>
            {tooLarge && (
              <Notice tone="warn">
                画像が大きすぎる可能性があります（約 {formatKb(sizeBytes)}）。保存容量を圧迫するため、より小さい画像への差し替えをおすすめします。
              </Notice>
            )}
            {broken && <Notice tone="error">画像を読み込めませんでした。URL や形式を確認してください。</Notice>}
          </div>
        )}

        {/* 入力方法の切り替え */}
        <div className="inline-flex w-full max-w-full flex-wrap overflow-hidden rounded-md border border-fuji/30 bg-white text-xs sm:w-auto" role="tablist" aria-label="画像の指定方法">
          {MODE_TABS.map(({ mode: m, label: tabLabel, Icon }) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1 px-2 py-1.5 font-semibold transition-colors sm:flex-none sm:px-3 ${
                mode === m ? "bg-fuji text-white" : "text-fuji-deep hover:bg-fuji-light"
              }`}
            >
              <Icon size={14} className="flex-shrink-0" />
              <span className="whitespace-nowrap">{tabLabel}</span>
            </button>
          ))}
        </div>

        {/* アップロード */}
        {mode === "upload" && (
          <div className="space-y-2">
            <input
              id={inputId}
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void handleFile(e.target.files?.[0])}
              disabled={busy}
            />
            <div className="flex flex-wrap items-center gap-2">
              <SmallButton tone="primary" onClick={() => fileInputRef.current?.click()} disabled={busy}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                {busy ? "変換中…" : value ? "別の画像を選ぶ" : "画像を選ぶ"}
              </SmallButton>
              <span className="text-xs text-sumi/80">長辺 {IMAGE_MAX_EDGE}px 以内に自動で縮小されます</span>
            </div>
            {error && <Notice tone="error">{error}</Notice>}
          </div>
        )}

        {/* URL */}
        {mode === "url" && (
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center" onBlur={commitUrl} onKeyDown={handleUrlKeyDown}>
              <div className="min-w-0 flex-1">
                <TextInput type="url" value={urlDraft} onChange={setUrlDraft} placeholder="https://example.com/image.png" />
              </div>
              <SmallButton tone="secondary" onClick={commitUrl} className="self-start sm:self-auto">
                適用
              </SmallButton>
            </div>
            <p className="text-xs text-sumi/80">入力後に Enter か欄の外をタップすると反映されます。</p>
          </div>
        )}

        {/* 同梱画像 */}
        {mode === "bundled" && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {BUNDLED_IMAGES.map((img) => {
                const selected = value === img.path;
                return (
                  <button
                    key={img.path}
                    type="button"
                    onClick={() => onChange(selected ? undefined : img.path)}
                    aria-pressed={selected}
                    title={img.label}
                    className={`flex w-16 flex-col items-center gap-1 rounded-md border p-1 transition-colors ${
                      selected ? "border-fuji bg-fuji-light ring-2 ring-fuji/30" : "border-fuji/20 bg-white hover:bg-washi-dark"
                    }`}
                  >
                    <img src={img.path} alt={img.label} className="h-16 w-16 rounded bg-washi-dark object-contain" loading="lazy" />
                    <span className="w-full truncate text-center text-[10px] leading-tight text-ink">{img.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-sumi/80">もう一度タップすると選択を解除します。</p>
          </div>
        )}
      </div>
    </Field>
  );
}
