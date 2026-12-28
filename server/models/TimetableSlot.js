import mongoose from "mongoose";

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const SLOT_COLORS = ["blue", "green", "amber", "purple", "rose", "slate"];

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const timetableSlotSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Slot owner is required."],
      index: true,
    },
    dayOfWeek: {
      type: String,
      required: [true, "Day of the week is required."],
      enum: {
        values: DAYS_OF_WEEK,
        message: "Day of the week must be Monday through Sunday.",
      },
    },
    startTime: {
      type: String,
      required: [true, "Start time is required."],
      match: [TIME_PATTERN, "Start time must be in HH:MM 24-hour format."],
    },
    endTime: {
      type: String,
      required: [true, "End time is required."],
      match: [TIME_PATTERN, "End time must be in HH:MM 24-hour format."],
    },
    subject: {
      type: String,
      required: [true, "Subject is required."],
      trim: true,
      maxlength: [80, "Subject must be 80 characters or fewer."],
      validate: {
        validator: (value) => typeof value === "string" && value.trim().length > 0,
        message: "Subject cannot be empty.",
      },
    },
    topic: {
      type: String,
      default: "",
      trim: true,
      maxlength: [200, "Topic must be 200 characters or fewer."],
    },
    color: {
      type: String,
      enum: {
        values: SLOT_COLORS,
        message: "Invalid color label.",
      },
      default: "blue",
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

timetableSlotSchema.index({ user: 1, dayOfWeek: 1, startTime: 1 });

const TimetableSlot = mongoose.model("TimetableSlot", timetableSlotSchema);

export default TimetableSlot;
