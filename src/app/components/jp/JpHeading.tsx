import type { ReactNode } from "react";

interface JpHeadingProps {
  children: ReactNode;
  /** 上に小さく添える文字（例: 第一の謎） */
  kicker?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  light?: boolean;
}

const SIZE: Record<NonNullable<JpHeadingProps["size"]>, string> = {
  sm: "text-lg",
  md: "text-2xl",
  lg: "text-3xl md:text-4xl",
  xl: "text-4xl md:text-5xl",
};

/** 金線つきの和風見出し */
export default function JpHeading({ children, kicker, className = "", size = "md", light = false }: JpHeadingProps) {
  return (
    <div className={`text-center ${className}`}>
      {kicker && (
        <p className={`text-xs tracking-[0.35em] mb-1 ${light ? "text-washi/70" : "text-fuji-deep/70"}`}>
          {kicker}
        </p>
      )}
      <h2 className={`jp-heading justify-center font-mincho font-bold tracking-wider ${SIZE[size]} ${light ? "text-washi" : "text-ink"}`}>
        <span>{children}</span>
      </h2>
    </div>
  );
}
