export type ProfileTabId = "posts" | "reviews" | "favorites" | "relationships";

const TABS: { id: ProfileTabId; label: string }[] = [
  { id: "posts", label: "Gönderiler" },
  { id: "reviews", label: "İncelemeler" },
  { id: "favorites", label: "Favoriler" },
  { id: "relationships", label: "İlişkiler" },
];

type Props = {
  activeTab: ProfileTabId;
  counts: Record<ProfileTabId, number>;
  onChange: (tab: ProfileTabId) => void;
};

export function ProfileTabs({ activeTab, counts, onChange }: Props) {
  return (
    <div className="profile-tabs">
      {TABS.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => onChange(id)}>
          <strong>{counts[id]}</strong>
          {label}
        </button>
      ))}
    </div>
  );
}
