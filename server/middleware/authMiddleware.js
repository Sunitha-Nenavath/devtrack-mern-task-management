import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError } from "./errorMiddleware.js";

/**
 * Returns JWT_SECRET from environment or raises a safe server configuration error.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new AppError(
      500,
      "Server authentication is not configured. Set JWT_SECRET in the environment."
    );
  }
  return secret;
}

/**
 * Protects private routes by verifying the Bearer JWT token
 * and attaching the authenticated user to req.user.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return next(new AppError(401, "Authentication required. Please sign in."));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, "Authentication token is missing."));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      const message =
        err.name === "TokenExpiredError"
          ? "Your session has expired. Please sign in again."
          : "Invalid authentication token. Please sign in again.";
      return next(new AppError(401, message));
    }

    const user = await User.findById(decoded.sub).select("_id name email createdAt");
    if (!user) {
      return next(new AppError(401, "User account no longer exists."));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
