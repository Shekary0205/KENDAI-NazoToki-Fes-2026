import { Link } from "react-router";
import { MapPin, Search, Trophy, ScrollText } from "lucide-react";
import { Button } from "./ui/button";
import JpScene from "./jp/JpScene";
import JpHeading from "./jp/JpHeading";
import { DragonSilhouette } from "./jp/motifs";
import { useFestival } from "../context/FestivalContext";
import { loadParticipantAccount } from "../data/progress";
import { COURSE_PALETTES } from "../theme/palette";

export default function Home() {
  const { festival, source } = useFestival();
  const account = loadParticipantAccount();

  /** テストプレイ用に開いたタブなら、作成画面のタブに戻るためにこのタブを閉じる */
  const openEditor = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (source === "preview" && window.opener) {
      e.preventDefault();
      window.close();
    }
  };

  return (
    <JpScene variant="washi" wisteria petals>
      <div className="mx-auto max-w-2xl px-4 pb-10 pt-16 md:pt-20 space-y-8">
        {/* タイトル */}
        <div className="text-center space-y-3">
          <DragonSilhouette className="mx-auto w-48 text-fuji/50 float-slow" />
          <p className="font-brush text-6xl md:text-7xl text-fuji-deep tracking-[0.15em]">藤龍祭</p>
          <h1 className="font-mincho text-2xl md:text-3xl font-bold text-ink tracking-wider">
            {festival.title}
          </h1>
          <p className="text-sm text-sumi tracking-widest">{festival.subtitle}</p>
        </div>

        {/* 紹介 */}
        <section className="jp-frame rounded-xl bg-white/85 p-6 md:p-8 space-y-6">
          <JpHeading size="md">物語</JpHeading>
          {festival.description && (
            <p className="whitespace-pre-line text-center font-mincho text-base leading-loose text-ink">
              {festival.description}
            </p>
          )}

          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-fuji-light text-fuji-deep">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-mincho text-lg font-bold text-ink">{festival.courses.length}つの道を巡る</h3>
                <p className="text-sm text-sumi">好きな道から始められます。順番は自由です。</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {festival.courses.map((course) => {
                    const p = COURSE_PALETTES[course.color];
                    return (
                      <li key={course.id} className={`rounded-full px-3 py-1 text-xs font-semibold ${p.badge}`}>
                        {course.icon} {course.name}
                        {course.area && <span className="ml-1 opacity-70">（{course.area}）</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-take-light text-take-deep">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-mincho text-lg font-bold text-ink">謎を解く</h3>
                <p className="text-sm text-sumi">
                  画面の案内に従ってブースを訪れ、掲示物やスタッフの言葉をヒントに謎を解こう。
                  行く手を阻む者が現れたら、クイズで打ち払え。
                </p>
              </div>
            </div>

            {festival.prizeInfo && (
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-kin-light text-kin-deep">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-mincho text-lg font-bold text-ink">景品</h3>
                  <p className="whitespace-pre-line text-sm text-sumi">{festival.prizeInfo}</p>
                </div>
              </div>
            )}
          </div>

          {festival.rules.length > 0 && (
            <div className="rounded-lg border border-kin/40 bg-kin-light/70 p-4">
              <h3 className="mb-2 flex items-center gap-2 font-mincho font-bold text-kin-deep">
                <ScrollText className="h-4 w-4" />
                注意事項
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
                {festival.rules.map((rule, i) => (
                  <li key={i}>{rule}</li>
                ))}
              </ul>
            </div>
          )}

          <Link to="/select" className="block">
            <Button className="h-14 w-full bg-gradient-to-r from-fuji to-fuji-deep text-lg font-mincho tracking-widest text-washi hover:from-fuji-deep hover:to-fuji-deep shadow-lg">
              コースを選ぶ
            </Button>
          </Link>
        </section>

        {account && (
          <p className="text-center text-xs text-sumi/80">
            {account.name} さん ／ 引き継ぎコード <span className="font-mono font-semibold tracking-wider">{account.participantId}</span>
          </p>
        )}

        <p className="text-center text-xs text-sumi/70">
          ©️ {new Date().getFullYear()} {festival.organizer}
          <a href="/editor" onClick={openEditor} className="ml-3 text-sumi/70 underline-offset-2 hover:underline">作成画面</a>
        </p>
      </div>
    </JpScene>
  );
}
