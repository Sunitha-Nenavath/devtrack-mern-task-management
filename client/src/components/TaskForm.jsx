import { useEffect, useState } from "react";
import {
  PRIORITIES,
  STATUSES,
  toDateInputValue,
  validateTaskForm,
} from "../utils/taskUtils.js";

const EMPTY_FORM = {
  title: "",
  description: "",
  priority: "Medium",
  status: "Pending",
  dueDate: "",
};

function TaskForm({ isOpen, initialTask, isSubmitting, serverError, onClose, onSubmit }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});

  const isEditMode = Boolean(initialTask?._id);

  useEffect(() => {
    if (!isOpen) return;

    if (initialTask) {
      setValues({
        title: initialTask.title || "",
        description: initialTask.description || "",
        priority: initialTask.priority || "Medium",
        status: initialTask.status || "Pending",
        dueDate: toDateInputValue(initialTask.dueDate),
      });
    } else {
      setValues(EMPTY_FORM);
    }
    setFieldErrors({});
  }, [isOpen, initialTask]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateTaskForm(values);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    await onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      priority: values.priority,
      status: values.status,
      dueDate: values.dueDate || null,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="modal-card modal-md">
        <div className="modal-header">
          <div>
            <h2 id="task-form-title">{isEditMode ? "Edit Task" : "Create New Task"}</h2>
            <p className="modal-subtitle">
              {isEditMode
                ? "Update task details, status, priority, or due date."
                : "Add a development task to your DevTrack workspace."}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close task form"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" />
              <line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {serverError && (
          <div className="form-alert" role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="task-form">
          <div className="form-field">
            <label htmlFor="task-title">
              Title <span className="required-star">*</span>
            </label>
            <input
              id="task-title"
              name="title"
              type="text"
              className={`input-control ${fieldErrors.title ? "input-error" : ""}`}
              placeholder="e.g., Build REST API validation middleware"
              value={values.title}
              onChange={handleChange}
              maxLength={120}
              autoFocus
            />
            {fieldErrors.title && (
              <span className="field-error" role="alert">
                {fieldErrors.title}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="task-description">Description</label>
            <textarea
              id="task-description"
              name="description"
              rows={4}
              className={`input-control textarea-control ${
                fieldErrors.description ? "input-error" : ""
              }`}
              placeholder="Add acceptance criteria, technical notes, or links..."
              value={values.description}
              onChange={handleChange}
              maxLength={1000}
            />
            <div className="field-hint-row">
              {fieldErrors.description ? (
                <span className="field-error" role="alert">
                  {fieldErrors.description}
                </span>
              ) : (
                <span className="field-hint">Optional technical details</span>
              )}
              <span className="char-count">{values.description.length}/1000</span>
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                name="priority"
                className={`input-control ${fieldErrors.priority ? "input-error" : ""}`}
                value={values.priority}
                onChange={handleChange}
              >
                {PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {fieldErrors.priority && (
                <span className="field-error" role="alert">
                  {fieldErrors.priority}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="task-status">Status</label>
              <select
                id="task-status"
                name="status"
                className={`input-control ${fieldErrors.status ? "input-error" : ""}`}
                value={values.status}
                onChange={handleChange}
              >
                {STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {fieldErrors.status && (
                <span className="field-error" role="alert">
                  {fieldErrors.status}
                </span>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="task-due-date">Due Date</label>
            <input
              id="task-due-date"
              name="dueDate"
              type="date"
              className={`input-control ${fieldErrors.dueDate ? "input-error" : ""}`}
              value={values.dueDate}
              onChange={handleChange}
            />
            {fieldErrors.dueDate && (
              <span className="field-error" role="alert">
                {fieldErrors.dueDate}
              </span>
            )}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? isEditMode
                  ? "Saving..."
                  : "Creating..."
                : isEditMode
                  ? "Save Changes"
                  : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TaskForm;
