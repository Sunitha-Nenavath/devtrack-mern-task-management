import mongoose from "mongoose";
import Task, { PRIORITIES, STATUSES } from "../models/Task.js";
import { AppError } from "../middleware/errorMiddleware.js";

const TITLE_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 1000;
const ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Escapes special regular-expression characters so user search input
 * is matched literally and cannot cause regex syntax errors or ReDoS.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Strictly checks whether a string is a canonical 24-hex MongoDB ObjectId.
 */
function isValidObjectId(id) {
  return (
    typeof id === "string" &&
    mongoose.Types.ObjectId.isValid(id) &&
    String(new mongoose.Types.ObjectId(id)) === id
  );
}

/**
 * Validates and parses a due date value.
 * Accepts null/empty string (clears the due date), YYYY-MM-DD, or full ISO strings.
 * Rejects rollover dates such as "2026-02-30".
 */
export function parseDueDate(value) {
  if (value === null || value === undefined || value === "") {
    return { valid: true, date: null };
  }

  if (typeof value !== "string" && !(value instanceof Date)) {
    return { valid: false, message: "Due date must be a valid date string." };
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? { valid: false, message: "Due date must be a valid date." }
      : { valid: true, date: value };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: true, date: null };
  }

  const dateOnlyMatch = trimmed.match(ISO_DATE_ONLY_PATTERN);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return { valid: false, message: "Due date is not a valid calendar date." };
    }

    return { valid: true, date: parsed };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, message: "Due date must be a valid date." };
  }

  return { valid: true, date: parsed };
}

/**
 * Independently validates task payloads on the backend for create and update requests.
 */
export function validateTaskInput(body, { isUpdate = false } = {}) {
  const errors = [];
  const sanitized = {};

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { errors: ["Request body must be a valid JSON object."], sanitized };
  }

  // Title validation (required on create; required to be non-empty if supplied on update)
  if (!isUpdate || "title" in body) {
    if (typeof body.title !== "string") {
      errors.push("Task title is required and must be text.");
    } else {
      const trimmedTitle = body.title.trim();
      if (!trimmedTitle) {
        errors.push("Task title cannot be empty.");
      } else if (trimmedTitle.length > TITLE_MAX_LENGTH) {
        errors.push(`Task title must be ${TITLE_MAX_LENGTH} characters or fewer.`);
      } else {
        sanitized.title = trimmedTitle;
      }
    }
  }

  // Description validation
  if ("description" in body) {
    if (body.description === null || body.description === undefined) {
      sanitized.description = "";
    } else if (typeof body.description !== "string") {
      errors.push("Description must be text.");
    } else {
      const trimmedDescription = body.description.trim();
      if (trimmedDescription.length > DESCRIPTION_MAX_LENGTH) {
        errors.push(`Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer.`);
      } else {
        sanitized.description = trimmedDescription;
      }
    }
  } else if (!isUpdate) {
    sanitized.description = "";
  }

  // Priority validation
  if ("priority" in body) {
    if (!PRIORITIES.includes(body.priority)) {
      errors.push(`Priority must be one of: ${PRIORITIES.join(", ")}.`);
    } else {
      sanitized.priority = body.priority;
    }
  } else if (!isUpdate) {
    sanitized.priority = "Medium";
  }

  // Status validation
  if ("status" in body) {
    if (!STATUSES.includes(body.status)) {
      errors.push(`Status must be one of: ${STATUSES.join(", ")}.`);
    } else {
      sanitized.status = body.status;
    }
  } else if (!isUpdate) {
    sanitized.status = "Pending";
  }

  // Due date validation
  if ("dueDate" in body) {
    const result = parseDueDate(body.dueDate);
    if (!result.valid) {
      errors.push(result.message);
    } else {
      sanitized.dueDate = result.date;
    }
  } else if (!isUpdate) {
    sanitized.dueDate = null;
  }

  if (isUpdate && errors.length === 0 && Object.keys(sanitized).length === 0) {
    errors.push("Provide at least one valid field to update.");
  }

  return { errors, sanitized };
}

/**
 * GET /api/tasks/stats
 * Returns aggregated dashboard statistics for the authenticated user.
 */
export async function getTaskStats(req, res, next) {
  try {
    const ownerFilter = { user: req.user._id };
    const [total, pending, inProgress, completed, highPriority] = await Promise.all([
      Task.countDocuments(ownerFilter),
      Task.countDocuments({ ...ownerFilter, status: "Pending" }),
      Task.countDocuments({ ...ownerFilter, status: "In Progress" }),
      Task.countDocuments({ ...ownerFilter, status: "Completed" }),
      Task.countDocuments({ ...ownerFilter, priority: "High" }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        total,
        pending,
        inProgress,
        completed,
        highPriority,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/tasks
 * Supports combined filtering via ?search=, ?status=, and ?priority=
 * strictly scoped to the authenticated user.
 */
export async function getTasks(req, res, next) {
  try {
    const filter = { user: req.user._id };
    const { search, status, priority } = req.query;

    if (typeof status === "string" && status.trim() && status !== "All") {
      if (!STATUSES.includes(status)) {
        return next(new AppError(400, `Invalid status filter. Use one of: ${STATUSES.join(", ")}.`));
      }
      filter.status = status;
    }

    if (typeof priority === "string" && priority.trim() && priority !== "All") {
      if (!PRIORITIES.includes(priority)) {
        return next(
          new AppError(400, `Invalid priority filter. Use one of: ${PRIORITIES.join(", ")}.`)
        );
      }
      filter.priority = priority;
    }

    if (typeof search === "string" && search.trim()) {
      filter.title = { $regex: escapeRegex(search.trim()), $options: "i" };
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/tasks/:id
 * Retrieves a single task owned by the authenticated user.
 */
export async function getTaskById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError(400, "Invalid task ID format."));
    }

    const task = await Task.findOne({ _id: id, user: req.user._id });
    if (!task) {
      return next(new AppError(404, "Task not found."));
    }

    return res.status(200).json({
      success: true,
      data: task,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/tasks
 * Validates and creates a new task document owned by the authenticated user.
 */
export async function createTask(req, res, next) {
  try {
    const { errors, sanitized } = validateTaskInput(req.body, { isUpdate: false });
    if (errors.length > 0) {
      return next(new AppError(400, errors[0], errors));
    }

    const task = await Task.create({ ...sanitized, user: req.user._id });

    return res.status(201).json({
      success: true,
      message: "Task created successfully.",
      data: task,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/tasks/:id
 * Validates and updates an existing task owned by the authenticated user.
 */
export async function updateTask(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError(400, "Invalid task ID format."));
    }

    const { errors, sanitized } = validateTaskInput(req.body, { isUpdate: true });
    if (errors.length > 0) {
      return next(new AppError(400, errors[0], errors));
    }

    const updatedTask = await Task.findOneAndUpdate(
      { _id: id, user: req.user._id },
      sanitized,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedTask) {
      return next(new AppError(404, "Task not found."));
    }

    return res.status(200).json({
      success: true,
      message: "Task updated successfully.",
      data: updatedTask,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/tasks/:id
 * Deletes an existing task owned by the authenticated user.
 */
export async function deleteTask(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError(400, "Invalid task ID format."));
    }

    const deletedTask = await Task.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deletedTask) {
      return next(new AppError(404, "Task not found."));
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully.",
      data: { id: deletedTask._id },
    });
  } catch (err) {
    return next(err);
  }
}
