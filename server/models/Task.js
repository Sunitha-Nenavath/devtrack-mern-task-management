import mongoose from "mongoose";

export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["Pending", "In Progress", "Completed"];

const taskSchema = new mongoose.Schema(
  {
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

// Indexes to keep filtering and newest-first sorting fast
taskSchema.index({ status: 1, priority: 1 });
taskSchema.index({ createdAt: -1 });

const Task = mongoose.model("Task", taskSchema);

export default Task;
