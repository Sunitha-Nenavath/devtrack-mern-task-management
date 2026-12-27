import { useEffect } from "react";
import TaskCard from "./TaskCard.jsx";
import EmptyState from "./EmptyState.jsx";
import {
  formatDate,
  formatDateTime,
  getPrioritySlug,
  getStatusSlug,
  isOverdue,
} from "../utils/taskUtils.js";

function TaskDetailModal({ task, onClose, onEdit, onDelete }) {
  useEffect(() => {
    if (!task) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-md">
        <div className="modal-header">
          <div className="badge-group">
            <span className={`badge badge-status-${getStatusSlug(task.status)}`}>
              <span className="badge-dot" aria-hidden="true" />
              {task.status}
            </span>
            <span className={`badge badge-priority-${getPrioritySlug(task.priority)}`}>
              {task.priority} Priority
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close task details"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" />
              <line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <h2 id="task-detail-title" className="detail-title">
          {task.title}
        </h2>

        <div className="detail-section">
          <span className="detail-label">Description</span>
          <p className="detail-description">
            {task.description ? task.description : "No description added for this task."}
          </p>
        </div>

        <dl className="detail-meta-grid">
          <div className="detail-meta-item">
            <dt>Due Date</dt>
            <dd className={overdue ? "text-danger" : ""}>
              {formatDate(task.dueDate)}
              {overdue ? " (Overdue)" : ""}
            </dd>
          </div>
          <div className="detail-meta-item">
            <dt>Task ID</dt>
            <dd className="mono">{task._id}</dd>
          </div>
          <div className="detail-meta-item">
            <dt>Created At</dt>
            <dd>{formatDateTime(task.createdAt)}</dd>
          </div>
          <div className="detail-meta-item">
            <dt>Last Updated</dt>
            <dd>{formatDateTime(task.updatedAt)}</dd>
          </div>
        </dl>

        <div className="modal-actions modal-actions-split">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => {
              onClose();
              onDelete(task);
            }}
          >
            Delete
          </button>
          <div className="modal-actions-right">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onClose();
                onEdit(task);
              }}
            >
              Edit Task
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskList({
  tasks,
  hasActiveFilters,
  selectedTask,
  onSelectTask,
  onCloseDetail,
  onEdit,
  onDelete,
  onClearFilters,
  onCreateTask,
}) {
  if (tasks.length === 0) {
    return hasActiveFilters ? (
      <EmptyState
        title="No matching tasks"
        description="Try adjusting your search query, status, or priority filters to see more tasks."
        actionLabel="Clear Filters"
        onAction={onClearFilters}
      />
    ) : (
      <EmptyState
        title="No tasks yet"
        description="Create your first development task to start tracking progress, priorities, and due dates."
        actionLabel="Create Task"
        onAction={onCreateTask}
      />
    );
  }

  return (
    <>
      <div className="task-grid" role="list" aria-label="Task list">
        {tasks.map((task) => (
          <div key={task._id} role="listitem">
            <TaskCard
              task={task}
              onView={onSelectTask}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </div>
        ))}
      </div>

      <TaskDetailModal
        task={selectedTask}
        onClose={onCloseDetail}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </>
  );
}

export default TaskList;
