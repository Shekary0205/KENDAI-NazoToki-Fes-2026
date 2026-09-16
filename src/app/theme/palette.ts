import type { CourseColor } from "../data/festival-types";

/** コースのテーマカラー定義（クラス名は Tailwind のスキャン対象になるよう文字列で列挙） */
export interface CoursePalette {
  key: CourseColor;
  /** 和名 */
  label: string;
  /** 見本色 */
  swatch: string;
  /** カードヘッダー背景 */
  headerBg: string;
  /** 薄い背景 */
  softBg: string;
  /** 枠線 */
  border: string;
  /** 文字色（濃） */
  text: string;
  /** バッジ */
  badge: string;
  /** ボタン（塗り） */
  button: string;
}

export const COURSE_PALETTES: Record<CourseColor, CoursePalette> = {
  fuji: {
    key: "fuji",
    label: "藤（紫）",
    swatch: "#7b5fb8",
    headerBg: "bg-gradient-to-r from-fuji-light to-washi",
    softBg: "bg-fuji-light",
    border: "border-fuji/40",
    text: "text-fuji-deep",
    badge: "bg-fuji-light text-fuji-deep border border-fuji/30",
    button: "bg-fuji hover:bg-fuji-deep text-white",
  },
  take: {
    key: "take",
    label: "竹（緑）",
    swatch: "#4f8a4b",
    headerBg: "bg-gradient-to-r from-take-light to-washi",
    softBg: "bg-take-light",
    border: "border-take/40",
    text: "text-take-deep",
    badge: "bg-take-light text-take-deep border border-take/30",
    button: "bg-take hover:bg-take-deep text-white",
  },
  ryu: {
    key: "ryu",
    label: "龍（紺）",
    swatch: "#2f5a8a",
    headerBg: "bg-gradient-to-r from-ryu-light to-washi",
    softBg: "bg-ryu-light",
    border: "border-ryu/40",
    text: "text-ryu-deep",
    badge: "bg-ryu-light text-ryu-deep border border-ryu/30",
    button: "bg-ryu hover:bg-ryu-deep text-white",
  },
  shu: {
    key: "shu",
    label: "朱（赤）",
    swatch: "#c0392b",
    headerBg: "bg-gradient-to-r from-shu-light to-washi",
    softBg: "bg-shu-light",
    border: "border-shu/40",
    text: "text-shu-deep",
    badge: "bg-shu-light text-shu-deep border border-shu/30",
    button: "bg-shu hover:bg-shu-deep text-white",
  },
  kin: {
    key: "kin",
    label: "金（黄）",
    swatch: "#b8912b",
    headerBg: "bg-gradient-to-r from-kin-light to-washi",
    softBg: "bg-kin-light",
    border: "border-kin/40",
    text: "text-kin-deep",
    badge: "bg-kin-light text-kin-deep border border-kin/30",
    button: "bg-kin hover:bg-kin-deep text-white",
  },
  sakura: {
    key: "sakura",
    label: "桜（桃）",
    swatch: "#d9738f",
    headerBg: "bg-gradient-to-r from-sakura-light to-washi",
    softBg: "bg-sakura-light",
    border: "border-sakura/40",
    text: "text-sakura-deep",
    badge: "bg-sakura-light text-sakura-deep border border-sakura/30",
    button: "bg-sakura hover:bg-sakura-deep text-white",
  },
  sumi: {
    key: "sumi",
    label: "墨（黒）",
    swatch: "#4a4552",
    headerBg: "bg-gradient-to-r from-sumi-light to-washi",
    softBg: "bg-sumi-light",
    border: "border-sumi/40",
    text: "text-sumi-deep",
    badge: "bg-sumi-light text-sumi-deep border border-sumi/30",
    button: "bg-sumi hover:bg-sumi-deep text-white",
  },
};

export const getCoursePalette = (color: string | undefined): CoursePalette =>
  COURSE_PALETTES[(color as CourseColor) in COURSE_PALETTES ? (color as CourseColor) : "fuji"];
