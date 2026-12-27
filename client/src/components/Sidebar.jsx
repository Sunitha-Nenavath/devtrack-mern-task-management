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
];

function Sidebar({ activeView, isOpen, stats, onSelectView, onClose }) {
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
            const count = item.statKey && stats ? stats[item.statKey] : null;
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
          <div className="sidebar-footer-title">MERN Workspace</div>
          <div className="sidebar-footer-text">Frigga Cloud Labs Assessment</div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
