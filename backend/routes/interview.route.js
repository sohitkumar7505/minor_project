import express from "express";
import InterviewSession from "../database/models/interviewSession.js";
import { protect } from "../middleware/auth.middleware.js";
import {
  generateQuestions,
  generateFinalReport,
  evaluateAnswer,
} from "../services/geminiservices.js";

const router = express.Router();

// 🔹 Start Interview
router.post("/start", protect, async (req, res) => {
  try {
    const { introduction, type, role } = req.body;

    if (!type || !role) {
      return res.status(400).json({
        error: "Missing required fields: type and role",
      });
    }

    const introText =
      introduction?.trim() ||
      `Candidate practicing for a ${type} interview for the ${role} position.`;

    const questions = await generateQuestions(type, role);

    if (!questions || questions.length === 0) {
      return res.status(500).json({
        error: "Failed to generate interview questions",
      });
    }

    const session = await InterviewSession.create({
      candidateId: req.user.id,
      type,
      role,
      introduction: introText,
      questions,
      answers: [],
      feedback: [],
      currentIndex: 0,
      status: "active",
      secureToken: `mock-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    });

    res.json({
      sessionId: session._id,
      message: "Interview started successfully",
      firstQuestion: questions[0],
      totalQuestions: questions.length,
    });
  } catch (error) {
    console.error("[Interview] Error starting interview:", error.message);
    res.status(500).json({
      error: "Failed to start interview. Please try again.",
    });
  }
});

// 🔹 Submit Answer to Current Question
router.post("/answer", protect, async (req, res) => {
  try {
    const { sessionId, answer } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: "Session ID is required" });
    }

    const session = await InterviewSession.findOne({
      _id: sessionId,
      candidateId: req.user.id,
      status: "active",
    });

    if (!session) {
      return res.status(404).json({
        error: "Invalid or expired session. Please start a new interview.",
      });
    }

    if (!answer || answer.trim().length === 0) {
      return res.status(400).json({ error: "Answer cannot be empty" });
    }

    const currentQuestion = session.questions[session.currentIndex];

    // Store the answer
    session.answers.push(answer.trim());
    session.currentIndex += 1;

    // Check if there are more questions
    if (session.currentIndex < session.questions.length) {
      await session.save();

      return res.json({
        nextQuestion: session.questions[session.currentIndex],
        progress: {
          current: session.currentIndex + 1,
          total: session.questions.length,
        },
      });
    }

    // Interview completed — generate final report
    const qaText = session.questions
      .map((q, i) => `Question ${i + 1}: ${q}\nAnswer: ${session.answers[i]}`)
      .join("\n\n");

    const report = await generateFinalReport(session.introduction, qaText);

    session.report = report;
    session.status = "completed";
    await session.save();

    res.json({
      message: "Interview completed successfully",
      report,
      summary: {
        totalQuestions: session.questions.length,
        completedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("[Interview] Error processing answer:", error.message);
    res.status(500).json({
      error: "Failed to process answer. Please try again.",
    });
  }
});

// 🔹 Get Interview Status
router.get("/status/:sessionId", protect, async (req, res) => {
  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      candidateId: req.user.id,
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json({
      sessionId: session._id,
      status: session.status,
      currentQuestion: session.currentIndex + 1,
      totalQuestions: session.questions.length,
      progress:
        ((session.currentIndex / session.questions.length) * 100).toFixed(0) +
        "%",
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch session status" });
  }
});

// 🔹 Get Interview History
router.get("/history", protect, async (req, res) => {
  try {
    const sessions = await InterviewSession.find({
      candidateId: req.user.id,
      status: "completed",
    })
      .select("type role report createdAt")
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, data: sessions });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch interview history" });
  }
});

// 🔹 Abandon Interview
router.delete("/abandon/:sessionId", protect, async (req, res) => {
  try {
    const session = await InterviewSession.findOneAndUpdate(
      { _id: req.params.sessionId, candidateId: req.user.id, status: "active" },
      { status: "abandoned" },
      { new: true }
    );

    if (!session) {
      return res.status(404).json({ error: "Active session not found" });
    }

    res.json({ message: "Interview session abandoned" });
  } catch (error) {
    res.status(500).json({ error: "Failed to abandon session" });
  }
});

export default router;