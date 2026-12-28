import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getTaskStats,
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
} from "../controllers/taskController.js";

const router = Router();

// Every task endpoint requires a valid authenticated user token
router.use(requireAuth);

// IMPORTANT: Define /stats BEFORE /:id so Express does not treat "stats" as an ObjectId
router.get("/stats", getTaskStats);

router.route("/").get(getTasks).post(createTask);
router.route("/:id").get(getTaskById).put(updateTask).delete(deleteTask);

export default router;
