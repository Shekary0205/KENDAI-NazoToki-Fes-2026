/**
 * 作成画面の共通UI部品
 */
import { createContext, useContext, useId, type ReactNode, type ChangeEvent } from "react";

/** Field のラベル id を配下の入力欄に伝える（aria-labelledby 用） */
const FieldLabelContext = createContext<string | undefined>(undefined);
const useFieldLabelId = () => useContext(FieldLabelContext);

interface FieldProps {
  label: string;
  help?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/** ラベル + 補足 + 入力欄 */
export function Field({ label, help, required, children, className = "" }: FieldProps) {
  const labelId = useId();
  return (
    <div className={`space-y-1.5 ${className}`}>
      <span id={labelId} className="block text-sm font-semibold text-ink">
        {label}
        {required && <span className="ml-1 text-shu text-xs">必須</span>}
      </span>
      <FieldLabelContext.Provider value={labelId}>{children}</FieldLabelContext.Provider>
      {help && <p className="text-xs text-sumi/80 leading-relaxed">{help}</p>}
    </div>
  );
}

const inputBase =
  "w-full rounded-md border border-fuji/30 bg-white px-3 py-2 text-base text-ink placeholder:text-sumi/40 focus:outline-none focus:ring-2 focus:ring-fuji/40 focus:border-fuji disabled:bg-washi-dark disabled:text-sumi";

interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  maxLength?: number;
  className?: string;
  type?: "text" | "password" | "url";
}

export function TextInput({ value, onChange, placeholder, disabled, maxLength, className = "", type = "text" }: TextInputProps) {
  const labelId = useFieldLabelId();
  return (
    <input
      aria-labelledby={labelId}
      type={type}
      value={value}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      maxLength={maxLength}
      className={`${inputBase} ${className}`}
    />
  );
}

interface TextAreaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
}

export function TextArea({ value, onChange, placeholder, rows = 3, className = "" }: TextAreaProps) {
  const labelId = useFieldLabelId();
  return (
    <textarea
      aria-labelledby={labelId}
      value={value}
      onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className={`${inputBase} leading-relaxed ${className}`}
    />
  );
}

interface NumberInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}

export function NumberInput({ value, onChange, min, max, step = 1, className = "" }: NumberInputProps) {
  const labelId = useFieldLabelId();
  return (
    <input
      aria-labelledby={labelId}
      type="number"
      value={Number.isFinite(value) ? value : ""}
      min={min}
      max={max}
      step={step}
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        const n = Number(e.target.value);
        if (!Number.isFinite(n)) return;
        let v = n;
        if (min !== undefined && v < min) v = min;
        if (max !== undefined && v > max) v = max;
        onChange(v);
      }}
      className={`${inputBase} ${className}`}
    />
  );
}

interface SelectInputProps<T extends string | number> {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  className?: string;
}

export function SelectInput<T extends string | number>({ value, onChange, options, className = "" }: SelectInputProps<T>) {
  const isNumber = typeof value === "number";
  const labelId = useFieldLabelId();
  return (
    <select
      aria-labelledby={labelId}
      value={String(value)}
      onChange={(e: ChangeEvent<HTMLSelectElement>) => {
        const raw = e.target.value;
        onChange((isNumber ? Number(raw) : raw) as T);
      }}
      className={`${inputBase} ${className}`}
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  help?: string;
}

export function Toggle({ checked, onChange, label, help }: ToggleProps) {
  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-fuji/50 ${
          checked ? "bg-fuji" : "bg-sumi/30"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
      <button type="button" onClick={() => onChange(!checked)} className="text-left select-none">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {help && <span className="block text-xs text-sumi/80">{help}</span>}
      </button>
    </div>
  );
}

interface SectionCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
  tone?: "default" | "fuji" | "take" | "shu" | "ryu";
}

const TONE_BORDER: Record<NonNullable<SectionCardProps["tone"]>, string> = {
  default: "border-fuji/20",
  fuji: "border-fuji/40",
  take: "border-take/40",
  shu: "border-shu/40",
  ryu: "border-ryu/40",
};

export function SectionCard({ title, description, children, actions, className = "", tone = "default" }: SectionCardProps) {
  return (
    <section className={`rounded-xl border bg-white/90 shadow-sm ${TONE_BORDER[tone]} ${className}`}>
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-fuji/10 px-4 py-3">
        <div>
          <h3 className="font-mincho text-base font-bold text-ink">{title}</h3>
          {description && <p className="text-xs text-sumi/80 mt-0.5">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      <div className="px-4 py-4 space-y-4">{children}</div>
    </section>
  );
}

type ButtonTone = "primary" | "secondary" | "danger" | "ghost";

interface SmallButtonProps {
  onClick?: () => void;
  children: ReactNode;
  tone?: ButtonTone;
  disabled?: boolean;
  title?: string;
  type?: "button" | "submit";
  className?: string;
}

const BUTTON_TONE: Record<ButtonTone, string> = {
  primary: "bg-fuji text-white hover:bg-fuji-deep border-transparent",
  secondary: "bg-white text-fuji-deep hover:bg-fuji-light border-fuji/40",
  danger: "bg-white text-shu hover:bg-shu-light border-shu/40",
  ghost: "bg-transparent text-sumi hover:bg-washi-dark border-transparent",
};

export function SmallButton({ onClick, children, tone = "secondary", disabled, title, type = "button", className = "" }: SmallButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${BUTTON_TONE[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

/** 絵文字の候補チップ */
export function EmojiPicker({
  value,
  onChange,
  suggestions,
}: {
  value: string;
  onChange: (v: string) => void;
  suggestions: string[];
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-3xl w-12 h-12 flex items-center justify-center rounded-lg border border-fuji/30 bg-white">
          {value || "？"}
        </span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="絵文字を入力"
          maxLength={4}
          className={`${inputBase} max-w-[10rem]`}
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {suggestions.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            className={`h-9 w-9 rounded-md border text-xl leading-none transition-colors ${
              value === emoji ? "border-fuji bg-fuji-light" : "border-fuji/20 bg-white hover:bg-washi-dark"
            }`}
            aria-label={emoji}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

/** 文字列リストの編集（1行1項目） */
export function StringListEditor({
  values,
  onChange,
  placeholder,
  addLabel = "追加",
  minItems = 0,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  minItems?: number;
}) {
  return (
    <div className="space-y-2">
      {values.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-6 text-right text-xs text-sumi/70">{i + 1}.</span>
          <input
            type="text"
            value={v}
            onChange={(e) => {
              const next = [...values];
              next[i] = e.target.value;
              onChange(next);
            }}
            placeholder={placeholder}
            className={inputBase}
          />
          <SmallButton
            tone="ghost"
            onClick={() => onChange(values.filter((_, j) => j !== i))}
            disabled={values.length <= minItems}
            title="削除"
          >
            ✕
          </SmallButton>
        </div>
      ))}
      <SmallButton tone="secondary" onClick={() => onChange([...values, ""])}>
        ＋ {addLabel}
      </SmallButton>
    </div>
  );
}

/** 警告・情報バナー */
export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "success"; children: ReactNode }) {
  const cls = {
    info: "bg-ryu-light border-ryu/30 text-ryu-deep",
    warn: "bg-kin-light border-kin/40 text-kin-deep",
    error: "bg-shu-light border-shu/40 text-shu-deep",
    success: "bg-take-light border-take/40 text-take-deep",
  }[tone];
  return <div className={`rounded-md border px-3 py-2 text-sm leading-relaxed ${cls}`}>{children}</div>;
}
