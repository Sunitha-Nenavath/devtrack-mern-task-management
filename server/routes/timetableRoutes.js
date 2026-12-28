import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getTimetableSlots,
  createTimetableSlot,
  updateTimetableSlot,
  deleteTimetableSlot,
} from "../controllers/timetableController.js";

const router = Router();

// Every timetable endpoint is strictly private to the signed-in user
router.use(requireAuth);

router.route("/").get(getTimetableSlots).post(createTimetableSlot);
router.route("/:id").put(updateTimetableSlot).delete(deleteTimetableSlot);

export default router;
