const NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    filter: { status: "All", priority: "All" },
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: "all",
    label: "All Tasks",
    filter: { status: "All", priority: "All" },
    statKey: "total",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="8" y1="6" x2="21" y2="6" strokeLinecap="round" />
        <line x1="8" y1="12" x2="21" y2="12" strokeLinecap="round" />
        <line x1="8" y1="18" x2="21" y2="18" strokeLinecap="round" />
        <circle cx="4" cy="6" r="1" fill="currentColor" />
        <circle cx="4" cy="12" r="1" fill="currentColor" />
        <circle cx="4" cy="18" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "pending",
    label: "Pending",
    filter: { status: "Pending", priority: "All" },
    statKey: "pending",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "in-progress",
    label: "In Progress",
    filter: { status: "In Progress", priority: "All" },
    statKey: "inProgress",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "completed",
    label: "Completed",
    filter: { status: "Completed", priority: "All" },
    statKey: "completed",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "high-priority",
    label: "High Priority",
    filter: { status: "All", priority: "High" },
    statKey: "highPriority",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 3l9.5 17h-19L12 3z" strokeLinejoin="round" />
        <line x1="12" y1="10" x2="12" y2="14" strokeLinecap="round" />
        <line x1="12" y1="17" x2="12.01" y2="17" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "timetable",
    label: "Study Timetable",
    filter: null,
    statKey: "timetable",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" strokeLinecap="round" />
        <line x1="8" y1="2" x2="8" y2="6" strokeLinecap="round" />
        <line x1="3" y1="10" x2="21" y2="10" />
        <path d="M8 14h2M14 14h2M8 18h2" strokeLinecap="round" />
      </svg>
    ),
  },
];

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "U";
}

function Sidebar({
  activeView,
  isOpen,
  stats,
  timetableCount = 0,
  user,
  onSelectView,
  onClose,
  onLogout,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="brand-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="8 7 3 12 8 17" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="16 7 21 12 16 17" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="14" y1="4" x2="10" y2="20" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <div className="brand-name">DevTrack</div>
            <div className="brand-sub">Developer Tasks</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const count =
              item.statKey === "timetable"
                ? timetableCount
                : item.statKey && stats
                  ? stats[item.statKey]
                  : null;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${activeView === item.id ? "sidebar-link-active" : ""}`}
                onClick={() => onSelectView(item)}
              >
                <span className="sidebar-link-left">
                  <span className="sidebar-link-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {count !== null && <span className="sidebar-count">{count}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <div className="sidebar-avatar" aria-hidden="true">
                {getInitials(user.name)}
              </div>
              <div className="sidebar-user-meta">
                <div className="sidebar-user-name">{user.name}</div>
                <div className="sidebar-user-email" title={user.email}>
                  {user.email}
                </div>
              </div>
            </div>
          )}
          <button type="button" className="sidebar-logout-btn" onClick={onLogout}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" strokeLinecap="round" />
              <polyline points="16 17 21 12 16 7" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="21" y1="12" x2="9" y2="12" strokeLinecap="round" />
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
