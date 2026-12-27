import { useEffect } from "react";

function DeleteConfirmation({ task, isDeleting, onCancel, onConfirm }) {
  useEffect(() => {
    if (!task) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [task, isDeleting, onCancel]);

  if (!task) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div className="modal-card modal-sm">
        <div className="modal-icon-danger" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="10" y1="11" x2="10" y2="17" strokeLinecap="round" />
            <line x1="14" y1="11" x2="14" y2="17" strokeLinecap="round" />
          </svg>
        </div>
        <h2 id="delete-modal-title">Delete task?</h2>
        <p className="modal-description">
          Are you sure you want to permanently delete{" "}
          <strong>&ldquo;{task.title}&rdquo;</strong>? This action cannot be undone.
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete Task"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteConfirmation;
