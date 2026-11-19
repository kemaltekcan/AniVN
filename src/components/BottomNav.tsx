import { formatUnreadCount } from "../domain/format";
import { GlobeIcon } from "./ui/icons";

export type TabId = "profile" | "messages" | "feed" | "library" | "discover";

const SIDE_TABS: { id: TabId; label: string }[] = [
  { id: "profile", label: "Profil" },
  { id: "messages", label: "Mesajlar" },
  { id: "library", label: "Listem" },
  { id: "discover", label: "Öneriler" },
];

type Props = { activeTab: TabId; unreadMessageCount: number; onChange: (tab: TabId) => void };

export function BottomNav({ activeTab, unreadMessageCount, onChange }: Props) {
  const renderTab = ({ id, label }: { id: TabId; label: string }) => (
    <button key={id} type="button" aria-current={activeTab === id ? "page" : undefined} onClick={() => onChange(id)}>
      {label}
      {id === "messages" && unreadMessageCount > 0 && (
        <span className="bottom-nav__badge" aria-label={`${unreadMessageCount} okunmamış mesaj`}>{formatUnreadCount(unreadMessageCount)}</span>
      )}
    </button>
  );

  return (
    <nav className="bottom-nav">
      {SIDE_TABS.slice(0, 2).map(renderTab)}
      <button type="button" className="bottom-nav__globe" aria-label="Keşfet" aria-current={activeTab === "feed" ? "page" : undefined} onClick={() => onChange("feed")}>
        <GlobeIcon />
      </button>
      {SIDE_TABS.slice(2).map(renderTab)}
    </nav>
  );
}
