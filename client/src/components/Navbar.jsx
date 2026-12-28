function Navbar({
  pageTitle,
  apiStatus,
  user,
  primaryActionLabel = "New Task",
  onToggleSidebar,
  onCreateTask,
  onRefresh,
  onLogout,
}) {
  const statusLabel =
    apiStatus === "connected"
      ? "API Connected"
      : apiStatus === "checking"
        ? "Checking API..."
        : "API Offline";

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" strokeLinecap="round" />
            <line x1="3" y1="12" x2="21" y2="12" strokeLinecap="round" />
            <line x1="3" y1="18" x2="21" y2="18" strokeLinecap="round" />
          </svg>
        </button>
        <div>
          <h1 className="navbar-title">{pageTitle}</h1>
        </div>
      </div>

      <div className="navbar-right">
        <span className={`api-pill api-pill-${apiStatus}`} title="Backend connection status">
          <span className="api-dot" aria-hidden="true" />
          <span className="api-pill-text">{statusLabel}</span>
        </span>

        <button
          type="button"
          className="icon-btn"
          onClick={onRefresh}
          title="Refresh data"
          aria-label="Refresh tasks and statistics"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12a9 9 0 11-2.64-6.36" strokeLinecap="round" />
            <polyline points="21 3 21 9 15 9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button type="button" className="btn btn-primary" onClick={onCreateTask}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" />
            <line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" />
          </svg>
          <span>{primaryActionLabel}</span>
        </button>

        {user && (
          <button
            type="button"
            className="btn btn-secondary btn-sm navbar-logout-btn"
            onClick={onLogout}
            title={`Sign out (${user.email})`}
          >
            Logout
          </button>
        )}
      </div>
    </header>
  );
}

export default Navbar;
