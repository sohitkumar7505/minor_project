import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import connectDB from "./database/connction.js";
import candidateRoutes from "./routes/candidate.route.js";
import companyRoutes from "./routes/company.route.js";
import interviewRoutes from "./routes/interview.route.js";
import aiInterviewRoutes from "./routes/aiinterview.route.js";
import memoryRoutes from "./routes/memory.route.js";
import cookieParser from "cookie-parser";

dotenv.config();
connectDB();

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;

// ── Socket.io ─────────────────────────────────────────────────────────────────
const io = new SocketIOServer(httpServer, {
  cors: { origin: ["http://localhost:5173", "http://localhost:3000"], credentials: true },
});

/** roomId → { [socketId]: { role, name, userId } } */
const rooms = new Map();

// ── Candidate-allowed events ──────────────────────────────────────────────────
const CANDIDATE_EVENTS = new Set([
  "join-room", "webrtc-offer", "webrtc-answer", "ice-candidate",
  "chat-message", "screen-share-toggle", "disconnect",
]);

// ── Interviewer-only events ───────────────────────────────────────────────────
const INTERVIEWER_EVENTS = new Set([
  "ai-question-select", "ai-instruction", "score-update",
  "note-update", "flag-candidate",
]);

import { verifySocketToken } from "./middleware/auth.middleware.js";

function parseCookies(cookieHeader = "") {
  return cookieHeader.split(";").reduce((cookies, pair) => {
    const [key, ...rest] = pair.trim().split("=");
    if (!key) return cookies;
    cookies[key] = rest.join("=");
    return cookies;
  }, {});
}

// ── Socket Authentication Middleware ─────────────────────────────────────────
io.use((socket, next) => {
  const cookies = parseCookies(socket.handshake.headers.cookie || "");
  const token = socket.handshake.auth?.token || socket.handshake.query?.token || cookies.token;

  if (token) {
    const user = verifySocketToken(token);
    if (!user) {
      return next(new Error("Authentication error: Invalid or expired token"));
    }
    socket.data.user = user;
    return next();
  }

  const name = socket.handshake.auth?.name || socket.handshake.query?.name || "Guest";
  const role = socket.handshake.auth?.role === "interviewer" ? "interviewer" : "candidate";
  socket.data.user = { id: `guest_${Date.now()}_${Math.random().toString(36).slice(2)}`, name, role };
  next();
});

io.on("connection", (socket) => {
  console.log(`[Socket] Authenticated connection from ${socket.data.user.name} (${socket.data.user.role})`);

  // ── Join room ──────────────────────────────────────────────────────────────
  socket.on("join-room", ({ roomId }) => {
    const { role, name, id: userId } = socket.data.user;

    // Enforce role constraints - only candidate and interviewer/admin allowed
    const safeRole = role === "interviewer" || role === "admin" ? "interviewer" : "candidate";

    socket.join(roomId);
    socket.data.roomConfig = { roomId, role: safeRole, name: name || safeRole, userId };

    if (!rooms.has(roomId)) rooms.set(roomId, new Map());
    rooms.get(roomId).set(socket.id, { role: safeRole, name: socket.data.roomConfig.name });

    const participants = [...rooms.get(roomId).entries()].map(([id, d]) => ({ socketId: id, ...d }));

    // Notify others
    socket.to(roomId).emit("user-joined", { socketId: socket.id, role: safeRole, name: socket.data.roomConfig.name, participants });
    // Send room state to new joiner
    socket.emit("room-joined", { roomId, socketId: socket.id, role: safeRole, participants });

    console.log(`[Socket] ${socket.data.roomConfig.name} (${safeRole}) joined room ${roomId}`);
  });

  // ── Guard helper ─────────────────────────────────────────────────────────
  const isInterviewer = () => socket.data?.role === "interviewer";

  // ── WebRTC signaling (all roles) ─────────────────────────────────────────
  socket.on("webrtc-offer", ({ target, offer, roomId }) => {
    socket.to(target).emit("webrtc-offer", { offer, from: socket.id, roomId });
  });
  socket.on("webrtc-answer", ({ target, answer, roomId }) => {
    socket.to(target).emit("webrtc-answer", { answer, from: socket.id, roomId });
  });
  socket.on("ice-candidate", ({ target, candidate, roomId }) => {
    socket.to(target).emit("ice-candidate", { candidate, from: socket.id, roomId });
  });
  socket.on("screen-share-toggle", ({ roomId, sharing }) => {
    socket.to(roomId).emit("screen-share-toggle", { from: socket.id, sharing });
  });
  socket.on("chat-message", ({ roomId, message, sender, timestamp, messageId }) => {
    // Preserve the original messageId so all room members receive the same id.
    const ts = timestamp || Date.now();
    const id = messageId || `${socket.id}-${ts}`;
    io.to(roomId).emit("chat-message", { message, sender, timestamp: ts, messageId: id });
  });

  // ── Interviewer-only socket events ────────────────────────────────────────

  /** Interviewer sends an AI instruction — only delivered to interviewer's own socket (stays private) */
  socket.on("ai-instruction", ({ roomId, instruction }) => {
    if (!isInterviewer()) return socket.emit("error", { code: "FORBIDDEN", message: "Interviewer only" });
    // Instruction is private — only sent back to interviewer, NOT broadcast to room
    socket.emit("ai-instruction-ack", { instruction });
    console.log(`[Socket] AI instruction in ${roomId}: ${instruction}`);
  });

  /** Interviewer selects a question to ask — question text sent to room, AI data kept private */
  socket.on("ai-question-select", ({ roomId, questionText }) => {
    if (!isInterviewer()) return socket.emit("error", { code: "FORBIDDEN" });
    // Send only plain text of the question to candidate — NO scores, categories, or AI metadata
    io.to(roomId).emit("question-announced", { question: questionText });
    console.log(`[Socket] Question announced in ${roomId}`);
  });

  /** Interviewer pushes a score update — ONLY to interviewer sockets in room, not candidate */
  socket.on("score-update", ({ roomId, score }) => {
    if (!isInterviewer()) return socket.emit("error", { code: "FORBIDDEN" });
    // Only send to interviewer sockets in this room
    const room = rooms.get(roomId);
    if (room) {
      for (const [sid, data] of room.entries()) {
        if (data.role === "interviewer") {
          io.to(sid).emit("score-update", { score, timestamp: Date.now() });
        }
      }
    }
  });

  /** Interviewer adds a private note */
  socket.on("note-update", ({ roomId, note }) => {
    if (!isInterviewer()) return socket.emit("error", { code: "FORBIDDEN" });
    socket.emit("note-saved", { note, timestamp: Date.now() }); // only back to same interviewer
  });

  // ── Disconnect ────────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    const { roomId, name, role } = socket.data || {};
    if (roomId && rooms.has(roomId)) {
      rooms.get(roomId).delete(socket.id);
      socket.to(roomId).emit("user-left", { socketId: socket.id, name, role });
      if (rooms.get(roomId).size === 0) rooms.delete(roomId);
    }
    console.log(`[Socket] Disconnected: ${socket.id} (${name}, ${role})`);
  });
});

// ── Express ───────────────────────────────────────────────────────────────────
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

app.get("/", (req, res) => res.json({ status: "ok", service: "internship-platform-api" }));
app.use("/api/candidate", candidateRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/ai-interview", aiInterviewRoutes);
app.use("/api/memory", memoryRoutes);

app.use((err, req, res, next) => {
  console.error("[Server Error]", err.message);
  res.status(err.status || 500).json({ error: err.message });
});

httpServer.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
  console.log(`[Server] Socket.io with role-based permissions ready`);
});