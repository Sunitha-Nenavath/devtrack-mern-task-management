import mongoose from "mongoose";

export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["Pending", "In Progress", "Completed"];

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Task owner is required."],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Task title is required."],
      trim: true,
      maxlength: [120, "Task title must be 120 characters or fewer."],
      validate: {
        validator: (value) => typeof value === "string" && value.trim().length > 0,
        message: "Task title cannot be empty.",
      },
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [1000, "Description must be 1000 characters or fewer."],
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: "Priority must be Low, Medium, or High.",
      },
      default: "Medium",
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: "Status must be Pending, In Progress, or Completed.",
      },
      default: "Pending",
    },
    dueDate: {
      type: Date,
      default: null,
      validate: {
        validator: (value) => value === null || (value instanceof Date && !Number.isNaN(value.getTime())),
        message: "Due date must be a valid date.",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound indexes to keep per-user filtering and newest-first sorting fast
taskSchema.index({ user: 1, status: 1, priority: 1 });
taskSchema.index({ user: 1, createdAt: -1 });

const Task = mongoose.model("Task", taskSchema);

export default Task;
