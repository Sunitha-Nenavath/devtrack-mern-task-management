import { useEffect, useMemo, useState } from "react";
import EmptyState from "./EmptyState.jsx";
import LoadingSpinner from "./LoadingSpinner.jsx";
import ErrorMessage from "./ErrorMessage.jsx";
import DeleteConfirmation from "./DeleteConfirmation.jsx";

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const SHORT_DAY = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

const SLOT_COLORS = [
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "amber", label: "Amber" },
  { id: "purple", label: "Purple" },
  { id: "rose", label: "Rose" },
  { id: "slate", label: "Slate" },
];

function getTodayName() {
  const index = new Date().getDay(); // 0 = Sun ... 6 = Sat
  return index === 0 ? "Sunday" : DAYS_OF_WEEK[index - 1];
}

function toMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return 0;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatTime12h(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return hhmm;
  const [hourStr, minStr] = hhmm.split(":");
  const hour = Number(hourStr);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minStr} ${period}`;
}

function formatDuration(startTime, endTime) {
  const diff = toMinutes(endTime) - toMinutes(startTime);
  if (diff <= 0) return "";
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

function formatTotalHours(totalMinutes) {
  if (totalMinutes <= 0) return "0h";
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

function SlotFormModal({ isOpen, defaultDay, initialSlot, isSubmitting, serverError, onClose, onSubmit }) {
  const [values, setValues] = useState({
    dayOfWeek: defaultDay,
    startTime: "09:00",
    endTime: "10:00",
    subject: "",
    topic: "",
    color: "blue",
  });
  const [fieldErrors, setFieldErrors] = useState({});

  const isEditMode = Boolean(initialSlot?._id);

  useEffect(() => {
    if (!isOpen) return;
    if (initialSlot) {
      setValues({
        dayOfWeek: initialSlot.dayOfWeek || defaultDay,
        startTime: initialSlot.startTime || "09:00",
        endTime: initialSlot.endTime || "10:00",
        subject: initialSlot.subject || "",
        topic: initialSlot.topic || "",
        color: initialSlot.color || "blue",
      });
    } else {
      setValues({
        dayOfWeek: defaultDay,
        startTime: "09:00",
        endTime: "10:00",
        subject: "",
        topic: "",
        color: "blue",
      });
    }
    setFieldErrors({});
  }, [isOpen, initialSlot, defaultDay]);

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
    const errors = {};

    if (!values.subject.trim()) {
      errors.subject = "Subject is required.";
    } else if (values.subject.trim().length > 80) {
      errors.subject = "Subject must be 80 characters or fewer.";
    }

    if (values.topic.trim().length > 200) {
      errors.topic = "Topic must be 200 characters or fewer.";
    }

    if (!values.startTime) {
      errors.startTime = "Start time is required.";
    }

    if (!values.endTime) {
      errors.endTime = "End time is required.";
    } else if (values.startTime && toMinutes(values.endTime) <= toMinutes(values.startTime)) {
      errors.endTime = "End time must be later than start time.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    await onSubmit({
      dayOfWeek: values.dayOfWeek,
      startTime: values.startTime,
      endTime: values.endTime,
      subject: values.subject.trim(),
      topic: values.topic.trim(),
      color: values.color,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="modal-card modal-md">
        <div className="modal-header">
          <div>
            <h2 id="slot-form-title">{isEditMode ? "Edit Study Block" : "Add Study Block"}</h2>
            <p className="modal-subtitle">
              Plan a focused session — overlapping times on the same day are automatically prevented.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close study block form"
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
            <label htmlFor="slot-subject">
              Subject <span className="required-star">*</span>
            </label>
            <input
              id="slot-subject"
              name="subject"
              type="text"
              className={`input-control ${fieldErrors.subject ? "input-error" : ""}`}
              placeholder="e.g., Data Structures & Algorithms"
              value={values.subject}
              onChange={handleChange}
              maxLength={80}
              autoFocus
            />
            {fieldErrors.subject && (
              <span className="field-error" role="alert">
                {fieldErrors.subject}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="slot-topic">Topic / Goal</label>
            <input
              id="slot-topic"
              name="topic"
              type="text"
              className={`input-control ${fieldErrors.topic ? "input-error" : ""}`}
              placeholder="e.g., Solve 3 graph BFS/DFS problems"
              value={values.topic}
              onChange={handleChange}
              maxLength={200}
            />
            {fieldErrors.topic && (
              <span className="field-error" role="alert">
                {fieldErrors.topic}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="slot-day">Day of Week</label>
            <select
              id="slot-day"
              name="dayOfWeek"
              className="input-control"
              value={values.dayOfWeek}
              onChange={handleChange}
            >
              {DAYS_OF_WEEK.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="slot-start">Start Time</label>
              <input
                id="slot-start"
                name="startTime"
                type="time"
                className={`input-control ${fieldErrors.startTime ? "input-error" : ""}`}
                value={values.startTime}
                onChange={handleChange}
              />
              {fieldErrors.startTime && (
                <span className="field-error" role="alert">
                  {fieldErrors.startTime}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="slot-end">End Time</label>
              <input
                id="slot-end"
                name="endTime"
                type="time"
                className={`input-control ${fieldErrors.endTime ? "input-error" : ""}`}
                value={values.endTime}
                onChange={handleChange}
              />
              {fieldErrors.endTime && (
                <span className="field-error" role="alert">
                  {fieldErrors.endTime}
                </span>
              )}
            </div>
          </div>

          <div className="form-field">
            <span className="detail-label" style={{ marginBottom: 2 }}>
              Color Tag
            </span>
            <div className="color-picker-row" role="radiogroup" aria-label="Color tag">
              {SLOT_COLORS.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  role="radio"
                  aria-checked={values.color === swatch.id}
                  aria-label={swatch.label}
                  className={`color-swatch color-swatch-${swatch.id} ${
                    values.color === swatch.id ? "color-swatch-active" : ""
                  }`}
                  onClick={() => setValues((prev) => ({ ...prev, color: swatch.id }))}
                />
              ))}
            </div>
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
                  : "Adding..."
                : isEditMode
                  ? "Save Changes"
                  : "Add Study Block"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StudyTimetable({
  slots,
  isLoading,
  errorMessage,
  isFormOpen,
  editingSlot,
  isSubmitting,
  formServerError,
  onRetry,
  onOpenCreate,
  onOpenEdit,
  onCloseForm,
  onSubmitSlot,
  onToggleComplete,
  onDeleteSlot,
}) {
  const todayName = useMemo(() => getTodayName(), []);
  const [selectedDay, setSelectedDay] = useState("All");
  const [slotToDelete, setSlotToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const summary = useMemo(() => {
    let totalMinutes = 0;
    let completedCount = 0;
    let todayCount = 0;
    slots.forEach((slot) => {
      totalMinutes += Math.max(0, toMinutes(slot.endTime) - toMinutes(slot.startTime));
      if (slot.completed) completedCount += 1;
      if (slot.dayOfWeek === todayName) todayCount += 1;
    });
    return {
      totalBlocks: slots.length,
      totalHours: formatTotalHours(totalMinutes),
      completedCount,
      todayCount,
    };
  }, [slots, todayName]);

  const groupedByDay = useMemo(() => {
    const map = {};
    DAYS_OF_WEEK.forEach((day) => {
      map[day] = [];
    });
    slots.forEach((slot) => {
      if (map[slot.dayOfWeek]) map[slot.dayOfWeek].push(slot);
    });
    return map;
  }, [slots]);

  const visibleDays = selectedDay === "All" ? DAYS_OF_WEEK : [selectedDay];
  const visibleSlotsCount = visibleDays.reduce(
    (sum, day) => sum + (groupedByDay[day]?.length || 0),
    0
  );

  const handleConfirmDelete = async () => {
    if (!slotToDelete?._id) return;
    setIsDeleting(true);
    try {
      await onDeleteSlot(slotToDelete._id);
      setSlotToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderSlotCard = (slot) => (
    <article
      key={slot._id}
      className={`slot-card slot-color-${slot.color || "blue"} ${
        slot.completed ? "slot-completed" : ""
      }`}
    >
      <div className="slot-time-col">
        <span className="slot-time-start">{formatTime12h(slot.startTime)}</span>
        <span className="slot-time-end">{formatTime12h(slot.endTime)}</span>
        <span className="slot-duration">{formatDuration(slot.startTime, slot.endTime)}</span>
      </div>

      <div className="slot-main-col">
        <div className="slot-subject-row">
          <h4 className="slot-subject">{slot.subject}</h4>
          {slot.completed && <span className="slot-done-badge">Done</span>}
        </div>
        {slot.topic && <p className="slot-topic">{slot.topic}</p>}
      </div>

      <div className="slot-actions">
        <button
          type="button"
          className={`icon-btn ${slot.completed ? "slot-check-active" : ""}`}
          onClick={() => onToggleComplete(slot)}
          title={slot.completed ? "Mark as not done" : "Mark as done"}
          aria-label={slot.completed ? `Mark ${slot.subject} incomplete` : `Mark ${slot.subject} complete`}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M5 12l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onOpenEdit(slot)}
          title="Edit study block"
          aria-label={`Edit ${slot.subject}`}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" strokeLinecap="round" />
            <path d="M16.5 3.5a2.12 2.12 0 113 3L7 19l-4 1 1-4 12.5-12.5z" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          onClick={() => setSlotToDelete(slot)}
          title="Delete study block"
          aria-label={`Delete ${slot.subject}`}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </article>
  );

  return (
    <section className="timetable-section" aria-label="Daily study timetable">
      <div className="timetable-summary-grid">
        <div className="summary-card summary-card-primary">
          <div className="summary-card-title">Today ({SHORT_DAY[todayName]})</div>
          <div className="summary-card-value">{summary.todayCount}</div>
          <div className="summary-card-subtitle">Scheduled study blocks</div>
        </div>
        <div className="summary-card summary-card-info">
          <div className="summary-card-title">Weekly Study Time</div>
          <div className="summary-card-value">{summary.totalHours}</div>
          <div className="summary-card-subtitle">{summary.totalBlocks} total blocks</div>
        </div>
        <div className="summary-card summary-card-success">
          <div className="summary-card-title">Completed</div>
          <div className="summary-card-value">{summary.completedCount}</div>
          <div className="summary-card-subtitle">Marked done this week</div>
        </div>
      </div>

      <div className="day-tabs" role="tablist" aria-label="Filter timetable by day">
        <button
          type="button"
          role="tab"
          aria-selected={selectedDay === "All"}
          className={`day-tab ${selectedDay === "All" ? "day-tab-active" : ""}`}
          onClick={() => setSelectedDay("All")}
        >
          All Week
        </button>
        {DAYS_OF_WEEK.map((day) => {
          const count = groupedByDay[day]?.length || 0;
          const isToday = day === todayName;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={selectedDay === day}
              className={`day-tab ${selectedDay === day ? "day-tab-active" : ""} ${
                isToday ? "day-tab-today" : ""
              }`}
              onClick={() => setSelectedDay(day)}
            >
              <span>{SHORT_DAY[day]}</span>
              {count > 0 && <span className="day-tab-count">{count}</span>}
            </button>
          );
        })}
      </div>

      <ErrorMessage message={errorMessage} onRetry={onRetry} />

      {isLoading ? (
        <LoadingSpinner label="Loading your study timetable..." />
      ) : !errorMessage && visibleSlotsCount === 0 ? (
        <EmptyState
          title={selectedDay === "All" ? "Your timetable is empty" : `No study blocks for ${selectedDay}`}
          description="Create daily time blocks for coding practice, DBMS, DSA, or system design to stay consistent."
          actionLabel="Add Study Block"
          onAction={() => onOpenCreate(selectedDay === "All" ? todayName : selectedDay)}
        />
      ) : !errorMessage ? (
        <div className="timetable-days-grid">
          {visibleDays.map((day) => {
            const daySlots = groupedByDay[day] || [];
            if (selectedDay === "All" && daySlots.length === 0) return null;
            return (
              <div key={day} className="timetable-day-group">
                <div className="timetable-day-header">
                  <h3>
                    {day}
                    {day === todayName && <span className="today-pill">Today</span>}
                  </h3>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onOpenCreate(day)}
                  >
                    + Add block
                  </button>
                </div>
                <div className="slot-list">{daySlots.map(renderSlotCard)}</div>
              </div>
            );
          })}
        </div>
      ) : null}

      <SlotFormModal
        isOpen={isFormOpen}
        defaultDay={selectedDay === "All" ? todayName : selectedDay}
        initialSlot={editingSlot}
        isSubmitting={isSubmitting}
        serverError={formServerError}
        onClose={onCloseForm}
        onSubmit={onSubmitSlot}
      />

      <DeleteConfirmation
        task={slotToDelete ? { title: `${slotToDelete.subject} (${slotToDelete.dayOfWeek})` } : null}
        isDeleting={isDeleting}
        onCancel={() => setSlotToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}

export default StudyTimetable;
