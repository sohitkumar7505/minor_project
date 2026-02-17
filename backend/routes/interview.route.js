import express from "express";
import sessions from "../services/session.js";
import { 
  generateQuestions, 
  generateFinalReport, 
  evaluateAnswer 
} from "../services/geminiservices.js";
import crypto from "crypto";

const router = express.Router();

// 🔹 Start Interview (Introduction)
router.post("/start", async (req, res) => {
  try {
    const { introduction, type, role } = req.body;

    // Validation
    if (!introduction || !type || !role) {
      return res.status(400).json({ 
        error: "Missing required fields: introduction, type, or role" 
      });
    }

    const sessionId = crypto.randomUUID();
    const questions = await generateQuestions(type, role);

    // Ensure we got valid questions
    if (!questions || questions.length === 0) {
      return res.status(500).json({ 
        error: "Failed to generate interview questions" 
      });
    }

    sessions[sessionId] = {
      introduction,
      type,
      role,
      questions,
      answers: [],
      feedback: [],
      currentIndex: 0,
      createdAt: new Date().toISOString()
    };

    res.json({
      sessionId,
      message: "Interview started successfully",
      firstQuestion: questions[0],
      totalQuestions: questions.length
    });
  } catch (error) {
    console.error("Error starting interview:", error);
    res.status(500).json({ 
      error: "Failed to start interview. Please try again." 
    });
  }
});

// 🔹 Submit Answer to Current Question
router.post("/answer", async (req, res) => {
  try {
    const { sessionId, answer } = req.body;
    const session = sessions[sessionId];

    if (!session) {
      return res.status(404).json({ 
        error: "Invalid session ID. Please start a new interview." 
      });
    }

    if (!answer || answer.trim().length === 0) {
      return res.status(400).json({ 
        error: "Answer cannot be empty" 
      });
    }

    const currentQuestion = session.questions[session.currentIndex];

    // Store the answer
    session.answers.push(answer);

    // Optional: Get quick feedback for this answer (can be used for real-time hints)
    // const feedback = await evaluateAnswer(currentQuestion, answer);
    // session.feedback.push(feedback);

    session.currentIndex++;

    // Check if there are more questions
    if (session.currentIndex < session.questions.length) {
      return res.json({
        nextQuestion: session.questions[session.currentIndex],
        progress: {
          current: session.currentIndex + 1,
          total: session.questions.length
        }
      });
    }

    // Interview completed - generate final report
    const qaText = session.questions
      .map((q, i) => `Question ${i + 1}: ${q}\nAnswer: ${session.answers[i]}`)
      .join("\n\n");

    const report = await generateFinalReport(
      session.introduction,
      qaText
    );

    // Keep session for 1 hour for potential review
    setTimeout(() => {
      delete sessions[sessionId];
    }, 60 * 60 * 1000);

    res.json({
      message: "Interview completed successfully",
      report,
      summary: {
        totalQuestions: session.questions.length,
        completedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("Error processing answer:", error);
    res.status(500).json({ 
      error: "Failed to process answer. Please try again." 
    });
  }
});

// 🔹 Get Interview Status (optional - for debugging)
router.get("/status/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const session = sessions[sessionId];

  if (!session) {
    return res.status(404).json({ error: "Session not found" });
  }

  res.json({
    sessionId,
    currentQuestion: session.currentIndex + 1,
    totalQuestions: session.questions.length,
    progress: ((session.currentIndex / session.questions.length) * 100).toFixed(0) + "%"
  });
});

// 🔹 Abandon Interview (optional - cleanup)
router.delete("/abandon/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  
  if (sessions[sessionId]) {
    delete sessions[sessionId];
    res.json({ message: "Interview session deleted" });
  } else {
    res.status(404).json({ error: "Session not found" });
  }
});

export default router;