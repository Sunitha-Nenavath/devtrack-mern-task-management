import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { getJwtSecret } from "../middleware/authMiddleware.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_ROUNDS = 10;

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), { expiresIn: "7d" });
}

/**
 * POST /api/auth/register
 * Creates a new user account with a bcrypt-hashed password and returns a JWT.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};
    const errors = [];

    const trimmedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const rawPassword = typeof password === "string" ? password : "";

    if (!trimmedName || trimmedName.length < 2) {
      errors.push("Name must be at least 2 characters.");
    } else if (trimmedName.length > 60) {
      errors.push("Name must be 60 characters or fewer.");
    }

    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      errors.push("Please enter a valid email address.");
    }

    if (rawPassword.length < 6) {
      errors.push("Password must be at least 6 characters.");
    } else if (rawPassword.length > 128) {
      errors.push("Password must be 128 characters or fewer.");
    }

    if (errors.length > 0) {
      return next(new AppError(400, errors[0], errors));
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new AppError(409, "An account with this email already exists."));
    }

    const passwordHash = await bcrypt.hash(rawPassword, SALT_ROUNDS);
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
    });

    const token = signToken(user._id);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: {
        token,
        user: formatUser(user),
      },
    });
  } catch (err) {
    // Handle rare race-condition duplicate key error from MongoDB unique index
    if (err?.code === 11000) {
      return next(new AppError(409, "An account with this email already exists."));
    }
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Verifies user credentials and returns a JWT token.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const rawPassword = typeof password === "string" ? password : "";

    if (!normalizedEmail || !rawPassword) {
      return next(new AppError(400, "Email and password are required."));
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user) {
      return next(new AppError(401, "Invalid email or password."));
    }

    const passwordMatches = await bcrypt.compare(rawPassword, user.passwordHash);
    if (!passwordMatches) {
      return next(new AppError(401, "Invalid email or password."));
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Signed in successfully.",
      data: {
        token,
        user: formatUser(user),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user profile.
 */
export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: formatUser(req.user),
    },
  });
}
