export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["Pending", "In Progress", "Completed"];

export function formatDate(value) {
  if (!value) return "No due date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function toDateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function isOverdue(dueDate, status) {
  if (!dueDate || status === "Completed") return false;
  const target = new Date(dueDate);
  if (Number.isNaN(target.getTime())) return false;
  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);
  return target.getTime() < todayUtc.getTime();
}

export function getStatusSlug(status) {
  if (status === "In Progress") return "in-progress";
  if (status === "Completed") return "completed";
  return "pending";
}

export function getPrioritySlug(priority) {
  if (priority === "High") return "high";
  if (priority === "Low") return "low";
  return "medium";
}

/**
 * Validates task form values on the client before submitting to the API.
 */
export function validateTaskForm(values) {
  const errors = {};
  const trimmedTitle = values.title.trim();

  if (!trimmedTitle) {
    errors.title = "Task title is required and cannot be empty.";
  } else if (trimmedTitle.length > 120) {
    errors.title = "Task title must be 120 characters or fewer.";
  }

  if (values.description.trim().length > 1000) {
    errors.description = "Description must be 1000 characters or fewer.";
  }

  if (!PRIORITIES.includes(values.priority)) {
    errors.priority = "Please choose a valid priority (Low, Medium, or High).";
  }

  if (!STATUSES.includes(values.status)) {
    errors.status = "Please choose a valid status (Pending, In Progress, or Completed).";
  }

  if (values.dueDate) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(values.dueDate);
    if (!match) {
      errors.dueDate = "Enter a valid date in YYYY-MM-DD format.";
    } else {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(Date.UTC(year, month - 1, day));
      if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
      ) {
        errors.dueDate = "Enter a real calendar date.";
      }
    }
  }

  return errors;
}
