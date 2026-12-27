import { PRIORITIES, STATUSES } from "../utils/taskUtils.js";

function FilterBar({
  search,
  status,
  priority,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onClearFilters,
  resultCount,
}) {
  const hasActiveFilters =
    search.trim() !== "" || status !== "All" || priority !== "All";

  return (
    <div className="filter-bar" role="region" aria-label="Search and filter tasks">
      <div className="search-field">
        <svg
          className="search-icon"
          viewBox="0 0 24 24"
          width="17"
          height="17"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="16.5" y1="16.5" x2="21" y2="21" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          className="input-control search-input"
          placeholder="Search tasks by title..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search tasks by title"
        />
      </div>

      <div className="filter-controls">
        <select
          className="input-control select-control"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          className="input-control select-control"
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="All">All Priorities</option>
          {PRIORITIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClearFilters}
          >
            Clear
          </button>
        )}

        <span className="result-count" aria-live="polite">
          {resultCount} {resultCount === 1 ? "task" : "tasks"}
        </span>
      </div>
    </div>
  );
}

export default FilterBar;
