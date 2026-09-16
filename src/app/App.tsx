import { useEffect, useState } from "react";
import { RouterProvider } from "react-router";
import { router } from "./routes";
import Opening from "./components/Opening";
import LoadingScreen from "./components/LoadingScreen";
import { BgmProvider } from "./context/BgmContext";
import { FestivalProvider, useFestival } from "./context/FestivalContext";
import InAppBrowserGuard from "./components/InAppBrowserGuard";
import AccountSetup from "./components/AccountSetup";
import { loadParticipantAccount, getClearedCourses } from "./data/progress";
import { consumePreviewParam } from "./data/festival-store";
import { registerAccountToServer, recordClearedCourseToServer } from "./utils/supabase";

// ?preview=1 付きで開かれたらプレビューモードにする（データ読み込みより前に実行）
consumePreviewParam();

const isEditorPath = () =>
  typeof window !== "undefined" && window.location.pathname.startsWith("/editor");

function PlayerApp() {
  const { festival, loading, source } = useFestival();
  const [hasAccount, setHasAccount] = useState(() => !!loadParticipantAccount());
  const [showOpening, setShowOpening] = useState(true);

  // 既存ユーザーをサーバーに同期（1セッション1回）
  useEffect(() => {
    if (!hasAccount || loading) return;
    // テストプレイ中は本番の集計に送らない
    if (source === "preview") return;
    if (sessionStorage.getItem("accountSyncedThisSession") === "true") return;
    const account = loadParticipantAccount();
    if (!account) return;
    registerAccountToServer(account.participantId, account.name).then(() => {
      sessionStorage.setItem("accountSyncedThisSession", "true");
      getClearedCourses().forEach((courseId) => {
        void recordClearedCourseToServer(account.participantId, courseId);
      });
    });
  }, [hasAccount, loading, source]);

  // InAppBrowserGuard は画面が切り替わっても再マウントされないよう、常に同じ位置に置く
  let screen: JSX.Element;
  if (loading) {
    screen = <LoadingScreen />;
  } else if (!hasAccount) {
    screen = <AccountSetup festival={festival} onComplete={() => setHasAccount(true)} />;
  } else if (showOpening) {
    screen = (
      <Opening
        eventTitle={festival.title}
        eventSubtitle={festival.subtitle}
        onComplete={() => setShowOpening(false)}
      />
    );
  } else {
    screen = (
      <BgmProvider>
        <RouterProvider router={router} />
      </BgmProvider>
    );
  }

  return (
    <>
      <InAppBrowserGuard />
      {screen}
    </>
  );
}

export default function App() {
  if (isEditorPath()) {
    // 作成画面: 参加登録・オープニングを通さない
    return (
      <FestivalProvider>
        <BgmProvider>
          <RouterProvider router={router} />
        </BgmProvider>
      </FestivalProvider>
    );
  }
  return (
    <FestivalProvider>
      <PlayerApp />
    </FestivalProvider>
  );
}
