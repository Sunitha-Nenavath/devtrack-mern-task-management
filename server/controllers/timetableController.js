import mongoose from "mongoose";
import TimetableSlot, { DAYS_OF_WEEK, SLOT_COLORS } from "../models/TimetableSlot.js";
import { AppError } from "../middleware/errorMiddleware.js";

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const SUBJECT_MAX_LENGTH = 80;
const TOPIC_MAX_LENGTH = 200;

function isValidObjectId(id) {
  return (
    typeof id === "string" &&
    mongoose.Types.ObjectId.isValid(id) &&
    String(new mongoose.Types.ObjectId(id)) === id
  );
}

function toMinutes(hhmm) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

function sortSlots(slots) {
  return slots.sort((a, b) => {
    const dayDiff = DAYS_OF_WEEK.indexOf(a.dayOfWeek) - DAYS_OF_WEEK.indexOf(b.dayOfWeek);
    if (dayDiff !== 0) return dayDiff;
    return a.startTime.localeCompare(b.startTime);
  });
}

export function validateSlotInput(body, { isUpdate = false, existingSlot = null } = {}) {
  const errors = [];
  const sanitized = {};

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { errors: ["Request body must be a valid JSON object."], sanitized };
  }

  if (!isUpdate || "dayOfWeek" in body) {
    if (!DAYS_OF_WEEK.includes(body.dayOfWeek)) {
      errors.push(`Day must be one of: ${DAYS_OF_WEEK.join(", ")}.`);
    } else {
      sanitized.dayOfWeek = body.dayOfWeek;
    }
  }

  if (!isUpdate || "startTime" in body) {
    if (typeof body.startTime !== "string" || !TIME_PATTERN.test(body.startTime)) {
      errors.push("Start time must be in HH:MM (24-hour) format.");
    } else {
      sanitized.startTime = body.startTime;
    }
  }

  if (!isUpdate || "endTime" in body) {
    if (typeof body.endTime !== "string" || !TIME_PATTERN.test(body.endTime)) {
      errors.push("End time must be in HH:MM (24-hour) format.");
    } else {
      sanitized.endTime = body.endTime;
    }
  }

  const effectiveStart = sanitized.startTime ?? existingSlot?.startTime;
  const effectiveEnd = sanitized.endTime ?? existingSlot?.endTime;
  if (
    effectiveStart &&
    effectiveEnd &&
    TIME_PATTERN.test(effectiveStart) &&
    TIME_PATTERN.test(effectiveEnd) &&
    toMinutes(effectiveEnd) <= toMinutes(effectiveStart)
  ) {
    errors.push("End time must be later than start time.");
  }

  if (!isUpdate || "subject" in body) {
    if (typeof body.subject !== "string") {
      errors.push("Subject is required.");
    } else {
      const trimmed = body.subject.trim();
      if (!trimmed) {
        errors.push("Subject cannot be empty.");
      } else if (trimmed.length > SUBJECT_MAX_LENGTH) {
        errors.push(`Subject must be ${SUBJECT_MAX_LENGTH} characters or fewer.`);
      } else {
        sanitized.subject = trimmed;
      }
    }
  }

  if ("topic" in body) {
    if (body.topic === null || body.topic === undefined) {
      sanitized.topic = "";
    } else if (typeof body.topic !== "string") {
      errors.push("Topic must be text.");
    } else {
      const trimmed = body.topic.trim();
      if (trimmed.length > TOPIC_MAX_LENGTH) {
        errors.push(`Topic must be ${TOPIC_MAX_LENGTH} characters or fewer.`);
      } else {
        sanitized.topic = trimmed;
      }
    }
  } else if (!isUpdate) {
    sanitized.topic = "";
  }

  if ("color" in body) {
    if (!SLOT_COLORS.includes(body.color)) {
      errors.push(`Color must be one of: ${SLOT_COLORS.join(", ")}.`);
    } else {
      sanitized.color = body.color;
    }
  } else if (!isUpdate) {
    sanitized.color = "blue";
  }

  if ("completed" in body) {
    if (typeof body.completed !== "boolean") {
      errors.push("Completed must be true or false.");
    } else {
      sanitized.completed = body.completed;
    }
  }

  return { errors, sanitized };
}

/**
 * Checks whether a study block overlaps any existing block on the same day for the user.
 */
async function findOverlappingSlot({ userId, dayOfWeek, startTime, endTime, excludeId = null }) {
  const query = {
    user: userId,
    dayOfWeek,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  return TimetableSlot.findOne(query);
}

/**
 * GET /api/timetable
 * Returns the authenticated user's study slots (optionally filtered by ?day=Monday).
 */
export async function getTimetableSlots(req, res, next) {
  try {
    const filter = { user: req.user._id };
    const { day } = req.query;

    if (typeof day === "string" && day.trim() && day !== "All") {
      if (!DAYS_OF_WEEK.includes(day)) {
        return next(new AppError(400, `Invalid day filter. Use one of: ${DAYS_OF_WEEK.join(", ")}.`));
      }
      filter.dayOfWeek = day;
    }

    const slots = await TimetableSlot.find(filter);
    sortSlots(slots);

    return res.status(200).json({
      success: true,
      count: slots.length,
      data: slots,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/timetable
 * Creates a new study slot for the authenticated user, rejecting overlapping times.
 */
export async function createTimetableSlot(req, res, next) {
  try {
    const { errors, sanitized } = validateSlotInput(req.body, { isUpdate: false });
    if (errors.length > 0) {
      return next(new AppError(400, errors[0], errors));
    }

    const overlap = await findOverlappingSlot({
      userId: req.user._id,
      dayOfWeek: sanitized.dayOfWeek,
      startTime: sanitized.startTime,
      endTime: sanitized.endTime,
    });

    if (overlap) {
      return next(
        new AppError(
          409,
          `This time overlaps with "${overlap.subject}" (${overlap.startTime}–${overlap.endTime}) on ${overlap.dayOfWeek}.`
        )
      );
    }

    const slot = await TimetableSlot.create({ ...sanitized, user: req.user._id });

    return res.status(201).json({
      success: true,
      message: "Study block added to your timetable.",
      data: slot,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/timetable/:id
 * Updates a study slot owned by the authenticated user, rejecting overlapping times.
 */
export async function updateTimetableSlot(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError(400, "Invalid timetable slot ID format."));
    }

    const existing = await TimetableSlot.findOne({ _id: id, user: req.user._id });
    if (!existing) {
      return next(new AppError(404, "Study block not found."));
    }

    const { errors, sanitized } = validateSlotInput(req.body, {
      isUpdate: true,
      existingSlot: existing,
    });
    if (errors.length > 0) {
      return next(new AppError(400, errors[0], errors));
    }

    const effectiveDay = sanitized.dayOfWeek ?? existing.dayOfWeek;
    const effectiveStart = sanitized.startTime ?? existing.startTime;
    const effectiveEnd = sanitized.endTime ?? existing.endTime;

    const overlap = await findOverlappingSlot({
      userId: req.user._id,
      dayOfWeek: effectiveDay,
      startTime: effectiveStart,
      endTime: effectiveEnd,
      excludeId: existing._id,
    });

    if (overlap) {
      return next(
        new AppError(
          409,
          `This time overlaps with "${overlap.subject}" (${overlap.startTime}–${overlap.endTime}) on ${overlap.dayOfWeek}.`
        )
      );
    }

    Object.assign(existing, sanitized);
    await existing.save();

    return res.status(200).json({
      success: true,
      message: "Study block updated.",
      data: existing,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/timetable/:id
 * Deletes a study slot owned by the authenticated user.
 */
export async function deleteTimetableSlot(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError(400, "Invalid timetable slot ID format."));
    }

    const deleted = await TimetableSlot.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) {
      return next(new AppError(404, "Study block not found."));
    }

    return res.status(200).json({
      success: true,
      message: "Study block removed.",
      data: { id: deleted._id },
    });
  } catch (err) {
    return next(err);
  }
}
