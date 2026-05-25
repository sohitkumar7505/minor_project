import jwt from "jsonwebtoken";

/** Standard auth — any logged-in user */
export const protect = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ message: "Not authorized" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};

/**
 * Interviewer-only guard.
 * Candidates will get 403 — they can NEVER access AI data or scoring.
 * Use after protect().
 */
export const interviewerOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Not authorized" });
  if (req.user.role !== "interviewer" && req.user.role !== "admin" && req.user.role !== "company") {
    return res.status(403).json({
      message: "Access denied — interviewer role required",
      code: "INTERVIEWER_ONLY",
    });
  }
  next();
};

/**
 * Validate socket token and return decoded user, or null.
 * Used in Socket.io middleware.
 */
export function verifySocketToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}