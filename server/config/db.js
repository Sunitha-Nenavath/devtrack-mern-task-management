import mongoose from "mongoose";

const READY_STATE_LABELS = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

/**
 * Returns a human-readable status string for the current Mongoose connection.
 */
export function getDbStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || "unknown";
}

/**
 * Connects to MongoDB Atlas using the MONGO_URI environment variable.
 * Never logs the raw connection string or credentials.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri || !uri.trim()) {
    throw new Error(
      "MONGO_URI is not set. Copy server/.env.example to server/.env and add your MongoDB Atlas connection string."
    );
  }

  if (uri.includes("<username>") || uri.includes("<password>") || uri.includes("<cluster-url>")) {
    throw new Error(
      "MONGO_URI still contains placeholder values. Update server/.env with your actual MongoDB Atlas URI."
    );
  }

  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
  return connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}
