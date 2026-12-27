import {
  formatDate,
  formatDateTime,
  isOverdue,
  getPrioritySlug,
  getStatusSlug,
} from "../utils/taskUtils.js";

function TaskCard({ task, onView, onEdit, onDelete }) {
  const overdue = isOverdue(task.dueDate, task.status);
  const prioritySlug = getPrioritySlug(task.priority);
  const statusSlug = getStatusSlug(task.status);

  return (
    <article className={`task-card task-card-priority-${prioritySlug}`}>
      <div className="task-card-header">
        <div className="badge-group">
          <span className={`badge badge-status-${statusSlug}`}>
            <span className="badge-dot" aria-hidden="true" />
            {task.status}
          </span>
          <span className={`badge badge-priority-${prioritySlug}`}>
            {task.priority}
          </span>
        </div>

        <div className="task-card-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onView(task)}
            title="View task details"
            aria-label={`View details for ${task.title}`}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(task)}
            title="Edit task"
            aria-label={`Edit ${task.title}`}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 20h9" strokeLinecap="round" />
              <path d="M16.5 3.5a2.12 2.12 0 113 3L7 19l-4 1 1-4 12.5-12.5z" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onDelete(task)}
            title="Delete task"
            aria-label={`Delete ${task.title}`}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <button type="button" className="task-title-btn" onClick={() => onView(task)}>
        {task.title}
      </button>

      <p className="task-description">
        {task.description ? task.description : "No description provided."}
      </p>

      <div className="task-card-footer">
        <span className={`task-due ${overdue ? "task-due-overdue" : ""}`}>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" strokeLinecap="round" />
            <line x1="8" y1="2" x2="8" y2="6" strokeLinecap="round" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          {overdue ? `Overdue · ${formatDate(task.dueDate)}` : formatDate(task.dueDate)}
        </span>

        <span className="task-updated" title={`Created: ${formatDateTime(task.createdAt)}`}>
          Updated {formatDate(task.updatedAt)}
        </span>
      </div>
    </article>
  );
}

export default TaskCard;
