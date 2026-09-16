import { useCallback, useEffect, useRef } from "react";
import { motion, useReducedMotion, type Transition } from "motion/react";
import { BambooStalk, DragonSilhouette, WisteriaCluster, FallingPetals } from "./jp/motifs";

/**
 * 藤龍祭 オープニング演出
 * 夜空 → 墨絵の山と森 → 竹 → 龍が横切る → 藤が垂れる → 「藤」「龍」「祭」 → タイトル → タップ案内
 * 画面のどこをタップしてもスキップ。onComplete は必ず一度だけ呼ぶ。
 */

interface OpeningProps {
  onComplete: () => void;
  /** 例: "藤龍祭 謎解き巡り" */
  eventTitle: string;
  /** 例: "高崎健康福祉大学 藤龍祭" */
  eventSubtitle: string;
}

/** 通常時の総尺（ms） */
const FULL_DURATION_MS = 5600;
/** prefers-reduced-motion 時の総尺（ms） */
const REDUCED_DURATION_MS = 1500;

/** 演出タイムライン（秒） */
const T = {
  reveal: 0,
  moon: 0.3,
  mountains: 0.2,
  bamboo: 0.5,
  dragon: 1.1,
  dragonCross: 1.9,
  petals: 1.4,
  wisteria: 1.6,
  kanji: 2.6,
  kanjiStep: 0.4,
  rule: 3.9,
  title: 4.0,
  subtitle: 4.3,
  hint: 4.7,
} as const;

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const GOLD_GLOW =
  "0 0 14px rgba(201,162,39,0.55), 0 0 36px rgba(201,162,39,0.28), 0 2px 2px rgba(0,0,0,0.4)";

/* ---------- 星（決定的な疑似乱数で配置） ---------- */
const STARS = Array.from({ length: 44 }, (_, i) => ({
  left: (i * 61 + 7) % 100,
  top: (i * 37 + 11) % 58,
  size: 1 + ((i * 13) % 3) * 0.5,
  base: 0.45 + ((i * 7) % 5) / 10,
  duration: 1.8 + ((i * 29) % 15) / 10,
  delay: ((i * 17) % 20) / 10,
}));

/* ---------- 墨絵風の山と森（SVG パス） ---------- */
const MOUNTAIN_FAR =
  "M0 300 L0 190 C80 150 140 120 220 140 C300 160 340 90 430 110 C520 130 560 70 650 95 C730 115 790 60 870 90 C930 110 970 130 1000 120 L1000 300 Z";
const MOUNTAIN_MID =
  "M0 300 L0 220 C60 200 120 170 190 190 C260 210 300 150 380 165 C450 178 500 140 580 160 C660 180 700 130 780 150 C860 170 920 150 1000 175 L1000 300 Z";

/** 杉林のシルエット（肩のある三角を並べる） */
function forestPath(seed: number, minH: number, maxH: number, step: number): string {
  const BASE = 300;
  const parts: string[] = [`M0 ${BASE} L0 ${(BASE - minH * 0.5).toFixed(1)}`];
  let x = 0;
  for (let i = 0; x < 1000; i++) {
    const w = step * (0.75 + ((i * 7 + seed * 5) % 6) / 10);
    const h = minH + (((i * 13 + seed * 3) % 11) / 10) * (maxH - minH);
    const cx = x + w / 2;
    const top = BASE - h;
    const shoulder = BASE - h * 0.62;
    const foot = BASE - h * 0.28;
    parts.push(
      `L${(x + w * 0.12).toFixed(1)} ${foot.toFixed(1)}`,
      `L${(x + w * 0.3).toFixed(1)} ${shoulder.toFixed(1)}`,
      `L${cx.toFixed(1)} ${top.toFixed(1)}`,
      `L${(x + w * 0.7).toFixed(1)} ${shoulder.toFixed(1)}`,
      `L${(x + w * 0.88).toFixed(1)} ${foot.toFixed(1)}`,
    );
    x += w;
  }
  parts.push(`L1000 ${(BASE - minH * 0.5).toFixed(1)} L1000 ${BASE} Z`);
  return parts.join(" ");
}

const FOREST_FAR = forestPath(1, 70, 130, 40);
const FOREST_NEAR = forestPath(2, 90, 170, 56);

const LANDSCAPE_LAYERS: Array<{ d: string; fill: string; opacity: number; height: string }> = [
  { d: MOUNTAIN_FAR, fill: "#2c3c62", opacity: 0.6, height: "42vh" },
  { d: MOUNTAIN_MID, fill: "#1f2b48", opacity: 0.9, height: "33vh" },
  { d: FOREST_FAR, fill: "#161e33", opacity: 1, height: "26vh" },
  { d: FOREST_NEAR, fill: "#0c1120", opacity: 1, height: "19vh" },
];

const KANJI = ["藤", "龍", "祭"] as const;

export default function Opening({ onComplete, eventTitle, eventSubtitle }: OpeningProps) {
  const reduced = useReducedMotion() === true;
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const id = window.setTimeout(finish, reduced ? REDUCED_DURATION_MS : FULL_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [finish, reduced]);

  /** 通常時は指定のディレイ・尺、reduced-motion 時は即座に短いフェードのみ */
  const tr = (delay: number, duration: number, ease: Transition["ease"] = EASE_OUT): Transition =>
    reduced ? { delay: 0, duration: 0.3 } : { delay, duration, ease };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="タップして始める（オープニングをスキップ）"
      onPointerDown={finish}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          finish();
        }
      }}
      className="relative h-dvh w-full overflow-hidden select-none touch-manipulation cursor-pointer outline-none bg-gradient-to-b from-ryu-deep via-[#1c2a45] to-sumi-deep text-washi"
    >
      {/* 1. 夜空: 月と星 */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[7%] right-[14%] h-14 w-14 rounded-full bg-washi/90 shadow-[0_0_40px_rgba(246,241,231,0.35),0_0_90px_rgba(201,162,39,0.18)]"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 0.9, scale: 1 }}
        transition={tr(T.moon, 1.2)}
      />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {STARS.map((s, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full bg-washi"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size }}
            initial={{ opacity: 0 }}
            animate={reduced ? { opacity: s.base } : { opacity: [0.15, s.base, 0.15] }}
            transition={
              reduced
                ? { duration: 0.3 }
                : { delay: s.delay, duration: s.duration, repeat: Infinity, ease: "easeInOut" }
            }
          />
        ))}
      </div>

      {/* 2. 墨絵風の山と森（奥から手前へ重ねる） */}
      {LANDSCAPE_LAYERS.map((layer, i) => (
        <motion.div
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0"
          style={{ height: layer.height }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={tr(T.mountains + i * 0.15, 1.1)}
        >
          <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="h-full w-full">
            <path d={layer.d} fill={layer.fill} opacity={layer.opacity} />
          </svg>
        </motion.div>
      ))}
      {/* 山際の靄 */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[17vh] h-[14vh] bg-gradient-to-t from-[#1c2a45]/60 via-[#1c2a45]/25 to-transparent"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={tr(T.mountains + 0.6, 1.2)}
      />

      {/* 3. 竹（左右からスライドイン。揺れは内側の要素に付ける） */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -left-3 h-[58vh] sm:h-[68vh]"
        initial={reduced ? { opacity: 0 } : { x: "-110%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={tr(T.bamboo, 0.9)}
      >
        <BambooStalk className="h-full w-auto overflow-visible bamboo-sway opacity-85" />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-5 h-[42vh] sm:left-10 sm:h-[50vh]"
        initial={reduced ? { opacity: 0 } : { x: "-140%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={tr(T.bamboo + 0.15, 0.9)}
      >
        <BambooStalk
          className="h-full w-auto overflow-visible bamboo-sway opacity-60"
          style={{ animationDelay: "1.5s" }}
        />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -right-3 h-[62vh] sm:h-[70vh]"
        initial={reduced ? { opacity: 0 } : { x: "110%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={tr(T.bamboo + 0.08, 0.9)}
      >
        <BambooStalk
          className="h-full w-auto overflow-visible bamboo-sway opacity-85 scale-x-[-1]"
          style={{ animationDelay: "0.8s" }}
        />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-6 hidden h-[46vh] sm:block sm:right-12"
        initial={reduced ? { opacity: 0 } : { x: "140%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={tr(T.bamboo + 0.25, 0.9)}
      >
        <BambooStalk
          className="h-full w-auto overflow-visible bamboo-sway opacity-55 scale-x-[-1]"
          style={{ animationDelay: "2.2s" }}
        />
      </motion.div>

      {/* 5. 舞う花びら（reduced-motion 時は非表示） */}
      {!reduced && (
        <motion.div
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: T.petals, duration: 1.2 }}
        >
          <FallingPetals count={16} />
        </motion.div>
      )}

      {/* 4. 龍が左から右へうねりながら横切る */}
      {!reduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-[14%] w-[88vw] max-w-[560px] text-gold"
          initial={{ x: "-110%", y: 30, opacity: 0 }}
          animate={{
            x: ["-110%", "-60%", "-10%", "45%", "125%"],
            y: [30, -26, 16, -36, -64],
            opacity: [0, 1, 1, 1, 0],
          }}
          transition={{
            delay: T.dragon,
            duration: T.dragonCross,
            times: [0, 0.25, 0.5, 0.78, 1],
            ease: "easeInOut",
          }}
        >
          <DragonSilhouette className="h-auto w-full drop-shadow-[0_0_14px_rgba(201,162,39,0.55)]" />
        </motion.div>
      )}
      {/* 通過後、右上に薄く残る龍 */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 top-[4%] w-[60vw] max-w-[340px] text-fuji-light"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.16 }}
        transition={tr(T.dragon + T.dragonCross - 0.2, 0.9)}
      >
        <DragonSilhouette className="h-auto w-full" />
      </motion.div>

      {/* 5. 上部から藤の花房が垂れ下がる */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-3 sm:px-10"
        aria-hidden="true"
      >
        {[
          { w: "w-9 sm:w-14", mt: "-mt-2", delay: 0, floatDelay: "0s", opacity: "opacity-90" },
          { w: "w-7 sm:w-12", mt: "-mt-6", delay: 0.15, floatDelay: "1.2s", opacity: "opacity-70" },
          { w: "w-8 sm:w-12", mt: "-mt-4", delay: 0.3, floatDelay: "0.6s", opacity: "opacity-80" },
          { w: "w-9 sm:w-14", mt: "-mt-3", delay: 0.1, floatDelay: "1.8s", opacity: "opacity-90" },
        ].map((c, i) => (
          <motion.div
            key={i}
            className={`${c.w} ${c.mt} ${c.opacity}`}
            initial={reduced ? { opacity: 0 } : { y: -120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={tr(T.wisteria + c.delay, 1.0)}
          >
            <WisteriaCluster className="h-auto w-full float-slow" style={{ animationDelay: c.floatDelay }} />
          </motion.div>
        ))}
      </div>

      {/* 6〜7. 「藤」「龍」「祭」とイベント名 */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
        <div className="relative -translate-y-4 sm:-translate-y-2">
          {/* 背後のやわらかな光 */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuji/30 blur-3xl sm:h-80 sm:w-80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={tr(T.kanji - 0.3, 1.4)}
          />

          <div className="relative flex items-end justify-center gap-2 sm:gap-6">
            {KANJI.map((ch, i) => (
              <motion.span
                key={ch}
                className="font-brush text-7xl leading-none text-washi sm:text-8xl"
                style={{ textShadow: GOLD_GLOW }}
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.4, filter: "blur(8px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                transition={tr(T.kanji + i * T.kanjiStep, 0.55)}
              >
                {ch}
              </motion.span>
            ))}
          </div>

          {/* 金の細線 */}
          <motion.div
            aria-hidden="true"
            className="relative mx-auto mt-5 h-px w-28 bg-gradient-to-r from-transparent via-gold to-transparent sm:w-40"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scaleX: 0 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={tr(T.rule, 0.7)}
          />

          <motion.h1
            className="relative mt-4 font-mincho text-lg font-medium tracking-widest text-washi sm:text-2xl"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={tr(T.title, 0.8)}
          >
            {eventTitle}
          </motion.h1>
          <motion.p
            className="relative mt-2 font-gothic text-xs tracking-wider text-washi/70 sm:text-sm"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={tr(T.subtitle, 0.8)}
          >
            {eventSubtitle}
          </motion.p>
        </div>
      </div>

      {/* 8. タップ案内 */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-[8%] z-10 flex justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={tr(T.hint, 0.8)}
      >
        <span className="jp-heading motion-safe:animate-pulse text-sm tracking-[0.3em] text-washi/80">
          タップして始める
        </span>
      </motion.div>

      {/* 暗転から明ける */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 bg-sumi-deep"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={tr(T.reveal, 0.9, "easeOut")}
      />
    </div>
  );
}
