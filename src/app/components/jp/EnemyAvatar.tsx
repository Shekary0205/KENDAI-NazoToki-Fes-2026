import type { BattleData } from "../../data/festival-types";

interface EnemyAvatarProps {
  battle: Pick<BattleData, "enemyName" | "enemyIcon" | "enemyImage" | "enemyImageScale" | "enemyImageFlip" | "enemyImageOffsetY">;
  /** 直径のクラス（例: "w-40 h-40"） */
  sizeClass?: string;
  /** 絵文字のサイズクラス */
  emojiClass?: string;
  className?: string;
  shaking?: boolean;
}

/** 敵のアイコン表示（画像 or 絵文字）。作成画面と戦闘画面で共通 */
export default function EnemyAvatar({
  battle,
  sizeClass = "w-40 h-40",
  emojiClass = "text-7xl",
  className = "",
  shaking = false,
}: EnemyAvatarProps) {
  const scale = battle.enemyImageScale && battle.enemyImageScale > 0 ? battle.enemyImageScale : 1;
  const flip = battle.enemyImageFlip ? -1 : 1;
  const offsetY = battle.enemyImageOffsetY || "0%";
  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-4 border-shu/70 bg-sumi-deep shadow-[0_0_40px_-8px_rgba(192,57,43,0.6)] flex items-center justify-center ${
        shaking ? "animate-shake" : ""
      } ${className}`}
    >
      {battle.enemyImage ? (
        <img
          src={battle.enemyImage}
          alt={battle.enemyName}
          className="w-full h-full object-contain"
          style={{ transform: `scale(${flip * scale}, ${scale}) translateY(${offsetY})` }}
          draggable={false}
        />
      ) : (
        <span className={`${emojiClass} leading-none select-none drop-shadow`} aria-label={battle.enemyName}>
          {battle.enemyIcon || "👹"}
        </span>
      )}
    </div>
  );
}
