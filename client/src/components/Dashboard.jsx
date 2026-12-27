import SummaryCard from "./SummaryCard.jsx";

function Dashboard({ stats, isLoading, onQuickFilter }) {
  const safeStats = stats || {
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    highPriority: 0,
  };

  const completionRate =
    safeStats.total > 0 ? Math.round((safeStats.completed / safeStats.total) * 100) : 0;

  const cards = [
    {
      key: "total",
      title: "Total Tasks",
      value: isLoading ? "—" : safeStats.total,
      subtitle: `${completionRate}% completed`,
      tone: "primary",
      filter: { status: "All", priority: "All" },
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 9h10M7 13h6" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      key: "pending",
      title: "Pending",
      value: isLoading ? "—" : safeStats.pending,
      subtitle: "Waiting to start",
      tone: "warning",
      filter: { status: "Pending", priority: "All" },
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      key: "inProgress",
      title: "In Progress",
      value: isLoading ? "—" : safeStats.inProgress,
      subtitle: "Currently active",
      tone: "info",
      filter: { status: "In Progress", priority: "All" },
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      key: "completed",
      title: "Completed",
      value: isLoading ? "—" : safeStats.completed,
      subtitle: "Done & verified",
      tone: "success",
      filter: { status: "Completed", priority: "All" },
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      key: "highPriority",
      title: "High Priority",
      value: isLoading ? "—" : safeStats.highPriority,
      subtitle: "Needs attention",
      tone: "danger",
      filter: { status: "All", priority: "High" },
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l9.5 17h-19L12 3z" strokeLinejoin="round" />
          <line x1="12" y1="10" x2="12" y2="14" strokeLinecap="round" />
          <line x1="12" y1="17" x2="12.01" y2="17" strokeLinecap="round" />
        </svg>
      ),
    },
  ];

  return (
    <section className="dashboard-section" aria-label="Task statistics">
      <div className="summary-grid">
        {cards.map((card) => (
          <SummaryCard
            key={card.key}
            title={card.title}
            value={card.value}
            subtitle={card.subtitle}
            tone={card.tone}
            icon={card.icon}
            onClick={onQuickFilter ? () => onQuickFilter(card.filter) : undefined}
          />
        ))}
      </div>

      <div className="progress-card">
        <div className="progress-card-header">
          <span className="progress-label">Overall Completion</span>
          <span className="progress-percent">{completionRate}%</span>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={completionRate} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${completionRate}%` }} />
        </div>
      </div>
    </section>
  );
}

export default Dashboard;
