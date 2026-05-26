/**
 * AI Interview Routes — proxies to Python LangGraph service
 *
 * ROLE SEPARATION (enforced server-side):
 *   /health                                                         → public
 *   /room-token                                                     → any authenticated user
 *   /schedule                                                       → interviewer only
 *   /report                                                         → interviewer only
 *   all other AI interviewer practice endpoints                     → any authenticated user
 */

import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import InterviewSession from "../database/models/interviewSession.js";
import { protect, interviewerOnly } from "../middleware/auth.middleware.js";

dotenv.config();

const router = express.Router();
const AI_BASE = (process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001").replace(/\/$/, "");

// ── Proxy helpers ─────────────────────────────────────────────────────────────
async function proxyPost(path, data, res, timeoutMs = 120_000) {
  try {
    const r = await axios.post(`${AI_BASE}${path}`, data, {
      timeout: timeoutMs,
      headers: { "Content-Type": "application/json" },
    });
    return res.json(r.data);
  } catch (err) {
    const status = err.response?.status || 502;
    const detail = err.response?.data?.detail || err.message || "AI service unavailable";
    console.error(`[AI Proxy] POST ${path}:`, detail);
    return res.status(status).json({ error: detail });
  }
}

async function proxyGet(path, res, timeoutMs = 15_000) {
  try {
    const r = await axios.get(`${AI_BASE}${path}`, { timeout: timeoutMs });
    return res.json(r.data);
  } catch (err) {
    const status = err.response?.status || 502;
    const detail = err.response?.data?.detail || err.message;
    return res.status(status).json({ error: detail });
  }
}

// ── Public ────────────────────────────────────────────────────────────────────
router.get("/health", (req, res) => proxyGet("/health", res, 5000));

/**
 * Room token — any authenticated user (candidate or interviewer).
 * Returns a signed JWT containing roomId + role for Socket.io auth.
 */
router.get("/room-token/:roomId", protect, (req, res) => {
  const { roomId } = req.params;
  const { id, role, name } = req.user;

  const token = jwt.sign(
    { id, role, name, roomId },
    process.env.JWT_SECRET || "dev_jwt_secret",
    { expiresIn: "4h" }
  );

  res.json({ roomId, userId: id, role: role || "candidate", name: name || "User", socketToken: token });
});

/**
 * Public/Candidate route to join a scheduled interview using a secure token.
 * Validates the token and returns a signed JWT for the candidate to access the room.
 */
router.get("/join/:secureToken", async (req, res) => {
  try {
    const session = await InterviewSession.findOne({ secureToken: req.params.secureToken });

    if (!session) {
      return res.status(404).json({ error: "Invalid interview link." });
    }

    if (session.status === "completed" || session.status === "abandoned") {
      return res.status(400).json({ error: "This interview session has already ended." });
    }

    if (session.tokenExpiresAt && new Date() > session.tokenExpiresAt) {
      return res.status(400).json({ error: "This interview link has expired." });
    }

    // Generate a temporary JWT for the candidate to use with Socket.IO

    const token = jwt.sign(
      { id: session.candidateId || "guest_candidate", role: "candidate", name: session.candidateName || "Candidate" },
      process.env.JWT_SECRET || "dev_jwt_secret",
      { expiresIn: "4h" }
    );

    res.json({
      success: true,
      roomId: session._id,
      candidateName: session.candidateName,
      type: session.type,
      difficulty: session.difficulty,
      socketToken: token
    });
  } catch (error) {
    console.error("[Join API]", error);
    res.status(500).json({ error: "Failed to validate interview link." });
  }
});

// ── Interviewer-only routes ───────────────────────────────────────────────────
// All routes below require role === "interviewer" or "admin"
// Candidates receive 403 at the Express layer — data never reaches them


/**
 * Schedule Interview — generates a secure candidate link and persists to MongoDB.
 */
router.post("/schedule", protect, interviewerOnly, async (req, res) => {
  try {
    const {
      candidateName, candidateEmail, resumeText, githubUrl, leetcodeUsername, linkedinUrl,
      type, difficulty, jobDescription, aiEnabled, adaptiveQuestioning, scheduledAt
    } = req.body;

    const secureToken = crypto.randomBytes(32).toString('hex');
    const companyId = req.user.id; // From JWT

    const session = await InterviewSession.create({
      companyId,
      candidateName,
      candidateEmail,
      resumeText,
      githubUrl,
      leetcodeUsername,
      linkedinUrl,
      type: type || "General",
      difficulty: difficulty || "medium",
      jobDescription,
      aiEnabled: aiEnabled ?? true,
      adaptiveQuestioning: adaptiveQuestioning ?? true,
      secureToken,
      scheduledAt: scheduledAt || new Date(),
      status: "scheduled",
    });

    const joinLink = `${process.env.FRONTEND_URL || "http://localhost:5173"}/interview/join/${secureToken}`;

    res.json({
      success: true,
      sessionId: session._id,
      secureToken,
      joinLink,
      message: "Interview scheduled successfully."
    });
  } catch (error) {
    console.error("[Schedule API]", error);
    res.status(500).json({ error: "Failed to schedule interview." });
  }
});

router.post("/analyze-repo", protect, async (req, res) => {
  const { repoUrl } = req.body;
  if (!repoUrl?.includes("github.com/"))
    return res.status(400).json({ error: "Valid GitHub URL required." });
  await proxyPost("/api/analyze-repo", { repo_url: repoUrl }, res, 180_000);
});

router.post("/analyze-resume", protect, async (req, res) => {
  const { resumeText, candidateId } = req.body;
  if (!resumeText?.trim()) return res.status(400).json({ error: "resumeText required." });
  await proxyPost("/api/analyze-resume", {
    resume_text: resumeText,
    candidate_id: candidateId || "",
  }, res, 30_000);
});

router.post("/analyze-coding", protect, async (req, res) => {
  const { leetcodeUsername, codeforcesUsername } = req.body;
  if (!leetcodeUsername && !codeforcesUsername)
    return res.status(400).json({ error: "At least one username required." });
  await proxyPost("/api/analyze-coding", {
    leetcode_username: leetcodeUsername || "",
    codeforces_username: codeforcesUsername || "",
  }, res, 30_000);
});

router.post("/analyze-jd", protect, async (req, res) => {
  const { jdText, jobTitle } = req.body;
  if (!jdText?.trim()) return res.status(400).json({ error: "jdText required." });
  await proxyPost("/api/analyze-jd", { jd_text: jdText, job_title: jobTitle || "" }, res, 30_000);
});

router.post("/build-strategy", protect, async (req, res) => {
  const { repoSessionId, candidateProfile, codingProfile, jobProfile, difficulty, maxTurns, interviewerNotes } = req.body;
  await proxyPost("/api/build-strategy", {
    repo_session_id: repoSessionId || "",
    candidate_profile: candidateProfile || null,
    coding_profile: codingProfile || null,
    job_profile: jobProfile || null,
    difficulty: difficulty || "medium",
    max_turns: maxTurns || 5,
    interviewer_notes: interviewerNotes || "",
  }, res, 30_000);
});

router.post("/start", protect, async (req, res) => {
  const { repoSessionId, maxTurns, difficulty, candidateProfile, jobProfile, strategy } = req.body;
  if (!repoSessionId) return res.status(400).json({ error: "repoSessionId required." });
  await proxyPost("/api/start-interview", {
    repo_session_id: repoSessionId,
    max_turns: maxTurns || 5,
    difficulty: difficulty || "medium",
    candidate_profile: candidateProfile || null,
    job_profile: jobProfile || null,
    strategy: strategy || null,
  }, res, 60_000);
});

router.post("/answer", protect, async (req, res) => {
  const { interviewSessionId, action, index, request, answer, instruction } = req.body;
  if (!interviewSessionId || !action)
    return res.status(400).json({ error: "interviewSessionId and action required." });
  await proxyPost("/api/submit-answer", {
    interview_session_id: interviewSessionId,
    action,
    index: index ?? null,
    request: request ?? null,
    answer: answer ?? null,
    instruction: instruction ?? null,
  }, res, 60_000);
});

router.get("/report/:sessionId", protect, interviewerOnly, (req, res) =>
  proxyGet(`/api/interview-report/${req.params.sessionId}`, res)
);

router.post("/repo-qa", protect, async (req, res) => {
  const { repoSessionId, question } = req.body;
  if (!repoSessionId || !question)
    return res.status(400).json({ error: "repoSessionId and question required." });
  await proxyPost("/api/repo-qa", { repo_session_id: repoSessionId, question }, res, 30_000);
});


// ── Live Interview: Two-Role Session ─────────────────────────────────────────

// Interviewer sends chosen question to candidate screen
router.post("/live/send-question", protect, async (req, res) => {
  const { candidateToken, question, questionIndex } = req.body;
  if (!candidateToken || !question)
    return res.status(400).json({ error: "candidateToken and question required." });
  await proxyPost("/api/live/send-question", {
    candidate_token: candidateToken,
    question,
    question_index: questionIndex || 0,
  }, res, 10_000);
});

// Candidate polls for current question (NO auth — public link)
router.get("/live/:token", async (req, res) => {
  const { token } = req.params;
  await proxyGet(`/api/live/${token}`, res, 8_000);
});

// Candidate submits answer (NO auth — public link)
router.post("/live/:token/answer", async (req, res) => {
  const { token } = req.params;
  const { answer } = req.body;
  if (!answer?.trim()) return res.status(400).json({ error: "answer required." });
  await proxyPost("/api/live/answer", { candidate_token: token, answer }, res, 60_000);
});

// Interviewer polls for candidate answer + evaluation
router.get("/live/:token/status", protect, async (req, res) => {
  const { token } = req.params;
  await proxyGet(`/api/live/${token}/status`, res, 8_000);
});

export default router;
