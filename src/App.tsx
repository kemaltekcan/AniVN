import { useState } from "react";
import type { ReactNode } from "react";
import { BottomNav } from "./components/BottomNav";
import type { TabId } from "./components/BottomNav";
import { FeedScreen } from "./features/feed/FeedScreen";
import { MessagesScreen } from "./features/messages/MessagesScreen";
import { useUnreadMessageCount } from "./features/messages/useUnreadMessageCount";
import { LibraryScreen } from "./features/library/LibraryScreen";
import { SuggestionsScreen } from "./features/suggestions/SuggestionsScreen";
import { usePresenceHeartbeat } from "./features/relationships/usePresenceHeartbeat";
import { BanNotice } from "./features/moderation/BanNotice";
import { MessageNavigationContext } from "./features/navigation/MessageNavigationContext";
import { ProfileNavigationContext } from "./features/navigation/ProfileNavigationContext";
import { ProfileScreen } from "./features/profile/ProfileScreen";
import { PublicProfileScreen } from "./features/profile/PublicProfileScreen";
import { useAppState } from "./state/useAppState";

type ActiveScreenProps = { tab: TabId; messagesScreen: ReactNode };

function ActiveScreen({ tab, messagesScreen }: ActiveScreenProps) {
  switch (tab) {
    case "profile":
      return <ProfileScreen />;
    case "library":
      return <LibraryScreen />;
    case "feed":
      return <FeedScreen />;
    case "messages":
      return messagesScreen;
    case "discover":
      return <SuggestionsScreen />;
  }
}

export function App() {
  const { userId } = useAppState();
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [viewedUserId, setViewedUserId] = useState<string | null>(null);
  const [openConversationId, setOpenConversationId] = useState<string | null>(null);
  const { unreadCount, refreshUnreadCount } = useUnreadMessageCount();
  usePresenceHeartbeat(); // "çevrim içi" bilgisi için dakikada bir sunucuya haber verir

  function openProfile(profileUserId: string) {
    if (profileUserId === userId) {
      setViewedUserId(null);
      setActiveTab("profile");
    } else {
      setViewedUserId(profileUserId);
    }
  }

  function openConversation(conversationId: string) {
    setViewedUserId(null);
    setActiveTab("messages");
    setOpenConversationId(conversationId);
  }

  function changeTab(tab: TabId) {
    setViewedUserId(null);
    setOpenConversationId(null);
    setActiveTab(tab);
  }

  // Sohbet açıkken alt menü gizlenir; yazma alanı ekranın en altına oturur (Geri düğmesiyle çıkılır).
  const isConversationOpen = activeTab === "messages" && openConversationId !== null && viewedUserId === null;

  const messagesScreen = (
    <MessagesScreen
      openConversationId={openConversationId}
      onOpenConversation={setOpenConversationId}
      onCloseConversation={() => setOpenConversationId(null)}
      onUnreadChanged={refreshUnreadCount}
    />
  );

  return (
    <ProfileNavigationContext.Provider value={{ openProfile }}>
      <MessageNavigationContext.Provider value={{ openConversation }}>
        <main className={isConversationOpen ? "app app--conversation" : "app"}>
          <BanNotice />
          {viewedUserId
            ? <PublicProfileScreen key={viewedUserId} userId={viewedUserId} onBack={() => setViewedUserId(null)} />
            : <ActiveScreen tab={activeTab} messagesScreen={messagesScreen} />}
        </main>
        {!isConversationOpen && <BottomNav activeTab={activeTab} unreadMessageCount={unreadCount} onChange={changeTab} />}
      </MessageNavigationContext.Provider>
    </ProfileNavigationContext.Provider>
  );
}
