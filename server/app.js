import express from "express";
import cors from "cors";
import taskRoutes from "./routes/taskRoutes.js";
import { getDbStatus } from "./config/db.js";
import { notFoundHandler, errorHandler } from "./middleware/errorMiddleware.js";

/**
 * Builds and returns the configured Express application.
 * Kept separate from server.js so automated tests can import it without side effects.
 */
export function createApp() {
  const app = express();
  const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

  // Allow requests from the React frontend origin
  app.use(
    cors({
      origin: clientOrigin,
      methods: ["GET", "POST", "PUT", "DELETE"],
    })
  );

  // Parse incoming JSON bodies with a safe size limit
  app.use(express.json({ limit: "100kb" }));

  // Health check endpoint reporting server & database connectivity
  app.get("/api/health", (req, res) => {
    const dbStatus = getDbStatus();
    res.status(200).json({
      success: true,
      message: "DevTrack API is running",
      data: {
        environment: process.env.NODE_ENV || "development",
        database: dbStatus,
        timestamp: new Date().toISOString(),
      },
    });
  });

  // Task management REST API routes
  app.use("/api/tasks", taskRoutes);

  // 404 and centralized error handling (must be registered last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
