import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/userSchema.js";

async function resolveUser(req) {
  const token = req.cookies?.token;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    // Load fresh role/approval from the DB so admin approvals take effect
    // immediately and deleted accounts lose access.
    const user = await User.findById(decoded.id).select(
      "role approvalStatus email name",
    );
    if (!user) return null;
    return {
      id: user._id.toString(),
      role: user.role,
      approvalStatus: user.approvalStatus,
      email: user.email,
      name: user.name,
    };
  } catch {
    return null;
  }
}

export const checkToken = async (req, res, next) => {
  const user = await resolveUser(req);
  if (!user) {
    return res.status(401).json({ message: "Please log in to continue" });
  }
  req.user = user;
  next();
};

// Attaches req.user if logged in, but never blocks the request.
export const optionalAuth = async (req, res, next) => {
  req.user = await resolveUser(req);
  next();
};
