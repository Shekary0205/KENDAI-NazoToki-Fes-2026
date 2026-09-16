import type { ReactNode } from "react";
import { BambooStalk, WisteriaCluster, AuspiciousCloud, FallingPetals } from "./motifs";

export type SceneVariant = "washi" | "night" | "battle" | "victory";

interface JpSceneProps {
  variant?: SceneVariant;
  /** 藤の花房を上部に表示 */
  wisteria?: boolean;
  /** 竹を左右に表示 */
  bamboo?: boolean;
  /** 花びらを舞わせる */
  petals?: boolean;
  /** 中央寄せ（縦方向） */
  center?: boolean;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASS: Record<SceneVariant, string> = {
  washi: "washi-texture text-ink",
  night: "bg-gradient-to-b from-ryu-deep via-[#1c2a45] to-sumi-deep text-washi",
  battle: "bg-gradient-to-b from-[#2a1f33] via-[#3a2233] to-[#1f1a24] text-washi",
  victory: "bg-gradient-to-b from-kin-light via-washi to-fuji-light text-ink",
};

/** 画面全体の和風背景。全プレイヤー画面の外枠として使う */
export default function JpScene({
  variant = "washi",
  wisteria = true,
  bamboo = false,
  petals = false,
  center = false,
  className = "",
  children,
}: JpSceneProps) {
  const dark = variant === "night" || variant === "battle";
  return (
    <div className={`relative min-h-screen overflow-hidden ${VARIANT_CLASS[variant]} ${className}`}>
      {/* 文様 */}
      {!dark && <div className="pointer-events-none absolute inset-0 seigaiha opacity-70" aria-hidden="true" />}
      {dark && (
        <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden="true">
          <AuspiciousCloud className="absolute -left-6 top-24 w-48 text-white/30" />
          <AuspiciousCloud className="absolute right-0 top-56 w-64 text-white/20" />
          <AuspiciousCloud className="absolute left-1/3 bottom-24 w-40 text-white/20" />
        </div>
      )}
      {/* 藤 */}
      {wisteria && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-2 md:px-10" aria-hidden="true">
          <WisteriaCluster className="w-10 md:w-14 -mt-2 opacity-90 float-slow" />
          <WisteriaCluster className="w-8 md:w-12 -mt-6 opacity-70 float-slow" style={{ animationDelay: "1.2s" }} />
          <WisteriaCluster className="w-10 md:w-14 -mt-3 opacity-90 float-slow" style={{ animationDelay: "0.6s" }} />
        </div>
      )}
      {/* 竹 */}
      {bamboo && (
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 hidden lg:block" aria-hidden="true">
          <BambooStalk className="absolute -left-2 bottom-0 h-[70vh] w-auto overflow-visible bamboo-sway opacity-80" />
          <BambooStalk className="absolute left-10 bottom-0 h-[50vh] w-auto overflow-visible bamboo-sway opacity-60" style={{ animationDelay: "1.5s" }} />
          <BambooStalk className="absolute -right-2 bottom-0 h-[65vh] w-auto overflow-visible bamboo-sway opacity-80 scale-x-[-1]" style={{ animationDelay: "0.8s" }} />
        </div>
      )}
      {petals && <FallingPetals />}
      <div className={`relative z-10 ${center ? "min-h-screen flex items-center justify-center" : ""}`}>
        {children}
      </div>
    </div>
  );
}
