import dotenv from "dotenv";
import { createApp } from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";

// Load environment variables from server/.env
dotenv.config();

const PORT = process.env.PORT || 5000;
const app = createApp();

async function startServer() {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`DevTrack server listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\nReceived ${signal}. Closing server and database connection...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (err) {
    console.error("Failed to start DevTrack server:", err.message);
    process.exit(1);
  }
}

startServer();
