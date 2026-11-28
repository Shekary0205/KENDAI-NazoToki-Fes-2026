import JpScene from "./jp/JpScene";
import { DragonSilhouette } from "./jp/motifs";

/** 謎解きデータ読み込み中の画面 */
export default function LoadingScreen() {
  return (
    <JpScene variant="night" wisteria={false} center>
      <div className="text-center space-y-6 px-6">
        <DragonSilhouette className="mx-auto w-56 text-gold/80 float-slow" />
        <p className="font-brush text-4xl text-washi tracking-widest">藤龍祭</p>
        <div className="flex justify-center gap-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full bg-fuji-light animate-pulse"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </div>
        <p className="text-sm text-washi/70 tracking-widest">謎解きを準備中…</p>
      </div>
    </JpScene>
  );
}
