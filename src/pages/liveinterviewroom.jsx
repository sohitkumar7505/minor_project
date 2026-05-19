import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { useWebRTC } from "../hooks/useWebRTC";

// ── Video Tile ──────────────────────────────────────────────────────
function VideoTile({ stream, label, muted = false, small = false }) {
  const ref = useRef(null);
  
  useEffect(() => {
    if (ref.current && stream) {
      ref.current.srcObject = stream;
    }
  }, [stream]);
  
  return (
    <div style={{
      position: "relative", borderRadius: 12, overflow: "hidden",
      background: "#0d1526", border: "1px solid rgba(255,255,255,0.08)",
      ...(small ? { width: 180, height: 120 } : { flex: 1, minHeight: 0 }),
    }}>
      {stream && stream.getTracks && stream.getTracks().length > 0 ? (
        <video 
          ref={ref} 
          autoPlay 
          playsInline 
          muted={muted}
          style={{ width: "100%", height: "100%", objectFit: "cover" }} 
        />
      ) : (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: "2rem" }}>👤</div>
          <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.4)" }}>{label}</span>
        </div>
      )}
      <div style={{ position: "absolute", bottom: 8, left: 10, fontSize: "0.7rem", color: "#fff", background: "rgba(0,0,0,0.5)", padding: "2px 8px", borderRadius: 20 }}>{label}</div>
    </div>
  );
}

// ── Control Button ──────────────────────────────────────────────────
function CtrlBtn({ icon, label, active, danger, onClick }) {
  return (
    <button onClick={onClick} title={label} style={{
      display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
      padding: "10px 16px", borderRadius: 12, border: "none", cursor: "pointer",
      background: danger ? "rgba(239,68,68,0.2)" : active ? "rgba(139,92,246,0.25)" : "rgba(255,255,255,0.07)",
      color: danger ? "#f87171" : active ? "#a78bfa" : "#cbd5e1",
      transition: "all 0.2s", fontSize: "1.1rem",
    }}>
      {icon}
      <span style={{ fontSize: "0.65rem", whiteSpace: "nowrap" }}>{label}</span>
    </button>
  );
}

// ── Main Component ──────────────────────────────────────────────────
export default function LiveInterviewRoom() {
  const { roomId } = useParams();
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const role = sp.get("role") || "candidate";
  const name = sp.get("name") || role;
  const interviewSessionId = sp.get("sessionId") || "";

  const [chat, setChat] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [instruction, setInstruction] = useState("");
  const [aiPanel, setAiPanel] = useState({ open: true, suggestions: [], loading: false, evaluation: null, question: "", phase: "idle" });
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);

  const { localStream, remoteStream, isConnected, isMuted, isVideoOff,
    isScreenSharing, roomUsers, connectionState,
    toggleMute, toggleVideo, toggleScreenShare, sendMessage, sendAIInstruction, socket } = useWebRTC({
    roomId, role, name,
    onMessage: (msg) => setChat(c => [...c, msg]),
    onRoomEvent: (event, data) => {
      if (event === "question-announced") {
        setAiPanel(p => ({ ...p, question: data.question, phase: "answering" }));
      }
    },
  });

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  const handleChat = () => {
    if (!chatInput.trim()) return;
    sendMessage(chatInput.trim());
    setChat(c => [...c, { message: chatInput.trim(), sender: name, timestamp: Date.now() }]);
    setChatInput("");
  };

  const startTranscription = () => {
    if (isTranscribing) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Speech Recognition not supported. Please use Chrome or Edge."); return; }

    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcriptChunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcriptChunk + " ";
        } else {
          interimText += transcriptChunk;
        }
      }
      setTranscript((prev) => (prev + finalText + interimText).trim());
    };

    recognition.onerror = () => setIsTranscribing(false);
    recognition.onend = () => setIsTranscribing(false);
    recognition.start();
    recognitionRef.current = recognition;
    setIsTranscribing(true);
  };

  const stopTranscription = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsTranscribing(false);
  };

  const applyTranscript = () => {
    if (!transcript.trim()) return;
    setAnswer(transcript.trim());
  };

  const clearTranscript = () => {
    setTranscript("");
  };

  // ── AI: Select question ──────────────────────────────────────────
  const selectQuestion = async (idx) => {
    if (!interviewSessionId) return;
    setAiPanel(p => ({ ...p, loading: true }));
    try {
      const res = await axios.post("/api/ai-interview/answer", {
        interviewSessionId, action: "select", index: idx,
      }, { withCredentials: true });
      if (res.data.status === "awaiting_answer") {
        const questionText = res.data.question;
        if (socket?.connected) {
          socket.emit("question-announced", { roomId, question: questionText });
        }
        setAiPanel(p => ({ ...p, loading: false, question: questionText, phase: "answering" }));
      }
    } catch {
      setAiPanel(p => ({ ...p, loading: false }));
    }
  };

  // ── AI: Submit answer ────────────────────────────────────────────
  const submitAnswer = async () => {
    if (!answer.trim() || !interviewSessionId) return;
    setAiPanel(p => ({ ...p, loading: true }));
    try {
      const res = await axios.post("/api/ai-interview/answer", {
        interviewSessionId, action: "answer", answer: answer.trim(),
      }, { withCredentials: true });
      setAnswer("");
      if (res.data.status === "next_round") {
        setAiPanel(p => ({ ...p, loading: false, evaluation: res.data.evaluation, suggestions: res.data.suggestions || [], phase: "evaluated" }));
      } else if (res.data.status === "completed") {
        setAiPanel(p => ({ ...p, loading: false, evaluation: res.data.evaluation, phase: "done" }));
      }
    } catch { setAiPanel(p => ({ ...p, loading: false })); }
  };

  // ── AI: Interviewer instruction ──────────────────────────────────
  const applyInstruction = async () => {
    if (!instruction.trim() || !interviewSessionId) return;
    sendAIInstruction(instruction);
    setAiPanel(p => ({ ...p, loading: true }));
    try {
      const res = await axios.post("/api/ai-interview/answer", {
        interviewSessionId, action: "instruct", instruction: instruction.trim(),
      }, { withCredentials: true });
      setInstruction("");
      if (res.data.suggestions) {
        setAiPanel(p => ({ ...p, loading: false, suggestions: res.data.suggestions, phase: "suggestions" }));
      }
    } catch { setAiPanel(p => ({ ...p, loading: false })); }
  };

  const endCall = () => {
    navigate(-1);
  };

  const stateColor = { connected: "#4ade80", ready: "#facc15", idle: "#64748b", "media-denied": "#f87171", disconnected: "#f87171" }[connectionState] || "#64748b";

  return (
    <div style={{ display: "flex", height: "100vh", background: "#060b18", color: "#f1f5f9", fontFamily: "Inter, sans-serif", overflow: "hidden" }}>

      {/* ── LEFT: Video Area ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "1rem", gap: "0.75rem", minWidth: 0 }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.5rem 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: stateColor, boxShadow: `0 0 8px ${stateColor}` }} />
            <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
              Live Interview — Room: {roomId?.slice(0, 8)}
            </span>
            <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
              {roomUsers.length} participant{roomUsers.length !== 1 ? "s" : ""}
            </span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={{ fontSize: "0.75rem", color: "#64748b", padding: "4px 10px", background: "rgba(255,255,255,0.05)", borderRadius: 20 }}>
              {role === "interviewer" ? "🎙 Interviewer" : "🧑‍💻 Candidate"}
            </span>
          </div>
        </div>

        {/* Main Video Area */}
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "minmax(0, 1.7fr) minmax(0, 0.9fr)", gap: "0.75rem", minHeight: 0 }}>
          <VideoTile stream={remoteStream} label={role === "interviewer" ? "Candidate" : "Interviewer"} />
          <div style={{ display: "grid", gap: "0.75rem" }}>
            <VideoTile stream={localStream} label={`${name} (You)`} muted small />
            <div style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "0.85rem", minHeight: 120, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700 }}>
                Live call controls
              </div>
              <div style={{ display: "grid", gap: 6, fontSize: "0.8rem", color: "#cbd5e1" }}>
                <span>Connection: {connectionState}</span>
                <span>Participants: {roomUsers.length}</span>
                <span>{isMuted ? "Microphone muted" : "Microphone active"}</span>
                <span>{isVideoOff ? "Camera off" : "Camera on"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", padding: "0.5rem 0", background: "rgba(13,21,38,0.8)", borderRadius: 16, backdropFilter: "blur(10px)" }}>
          <CtrlBtn icon={isMuted ? "🔇" : "🎙"} label={isMuted ? "Unmute" : "Mute"} active={isMuted} onClick={toggleMute} />
          <CtrlBtn icon={isVideoOff ? "📷" : "📹"} label={isVideoOff ? "Cam Off" : "Cam On"} active={isVideoOff} onClick={toggleVideo} />
          <CtrlBtn icon="🖥" label={isScreenSharing ? "Stop Share" : "Share Screen"} active={isScreenSharing} onClick={toggleScreenShare} />
          <CtrlBtn icon="💬" label="Chat" onClick={() => {}} />
          <CtrlBtn icon="🤖" label="AI Panel" active={aiPanel.open} onClick={() => setAiPanel(p => ({ ...p, open: !p.open }))} />
          <CtrlBtn icon="📞" label="End Call" danger onClick={endCall} />
        </div>

        {/* Chat */}
        <div style={{ maxHeight: 160, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
          {chat.map((m, i) => (
            <div key={i} style={{ fontSize: "0.8rem", padding: "4px 10px", background: "rgba(255,255,255,0.04)", borderRadius: 8 }}>
              <span style={{ color: "#a78bfa", fontWeight: 600 }}>{m.sender}: </span>
              <span style={{ color: "#cbd5e1" }}>{m.message}</span>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={chatInput} onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleChat()}
            placeholder="Type a message…" style={{
              flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8, padding: "6px 12px", color: "#f1f5f9", fontSize: "0.8rem", outline: "none",
            }} />
          <button onClick={handleChat} style={{ padding: "6px 16px", background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.8rem" }}>Send</button>
        </div>
      </div>

      {/* ── RIGHT: AI Panel ── */}
      {aiPanel.open && (
        <div style={{ width: 380, background: "#0d1526", borderLeft: "1px solid rgba(255,255,255,0.07)", display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* AI Header */}
          <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem" }}>🤖</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.875rem" }}>AI Interview Co-Pilot</div>
              <div style={{ fontSize: "0.7rem", color: "#64748b" }}>LangGraph · Gemini</div>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "1rem" }}>

            {/* Interviewer Instruction Panel */}
            {role === "interviewer" && (
              <div style={{ marginBottom: "1.25rem" }}>
                <p style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
                  🎛 Live AI Instruction
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                  {["Focus on backend", "Ask easier", "System design", "Test React knowledge", "Ask about Redis", "Project ownership"].map(q => (
                    <button key={q} onClick={() => setInstruction(q)} style={{
                      padding: "4px 10px", fontSize: "0.7rem", borderRadius: 20, cursor: "pointer",
                      background: instruction === q ? "rgba(139,92,246,0.25)" : "rgba(255,255,255,0.05)",
                      border: `1px solid ${instruction === q ? "rgba(139,92,246,0.5)" : "rgba(255,255,255,0.08)"}`,
                      color: instruction === q ? "#a78bfa" : "#94a3b8",
                    }}>{q}</button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <input value={instruction} onChange={e => setInstruction(e.target.value)}
                    placeholder="Custom instruction…" style={{
                      flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 8, padding: "6px 10px", color: "#f1f5f9", fontSize: "0.78rem", outline: "none",
                    }} />
                  <button onClick={applyInstruction} style={{ padding: "6px 12px", background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.75rem" }}>Apply</button>
                </div>
              </div>
            )}

            {/* Question Suggestions */}
            {(aiPanel.phase === "suggestions" || aiPanel.phase === "idle") && (
              <div style={{ marginBottom: "1rem" }}>
                <p style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase", marginBottom: 8 }}>
                  💡 Question Suggestions
                </p>
                {role === "interviewer" ? (
                  aiPanel.suggestions.map((s, i) => (
                    <button key={i} onClick={() => selectQuestion(i)} style={{
                      width: "100%", textAlign: "left", background: "rgba(139,92,246,0.06)",
                      border: "1px solid rgba(139,92,246,0.15)", borderRadius: 10, padding: "10px 12px",
                      marginBottom: 8, cursor: "pointer", color: "#f1f5f9", fontSize: "0.82rem", lineHeight: 1.5,
                    }}>
                      <span style={{ color: "#a78bfa", fontWeight: 600 }}>#{i + 1}</span> {s.question}
                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        <span style={{ fontSize: "0.65rem", background: "rgba(139,92,246,0.2)", color: "#c4b5fd", padding: "2px 8px", borderRadius: 20 }}>{s.category}</span>
                        <span style={{ fontSize: "0.65rem", background: "rgba(6,182,212,0.15)", color: "#67e8f9", padding: "2px 8px", borderRadius: 20 }}>{s.difficulty}</span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div style={{ padding: "14px", borderRadius: 12, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#cbd5e1" }}>
                    Waiting for the interviewer to select a question. When the question is chosen, you can speak your answer and have it transcribed into text for AI analysis.
                  </div>
                )}
              </div>
            )}

            {/* Active Question */}
            {aiPanel.phase === "answering" && (
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 10, padding: "12px", marginBottom: 10 }}>
                  <p style={{ fontSize: "0.7rem", color: "#a78bfa", fontWeight: 600, marginBottom: 6 }}>CURRENT QUESTION</p>
                  <p style={{ fontSize: "0.875rem", lineHeight: 1.6 }}>{aiPanel.question || "Question pending from the interviewer..."}</p>
                </div>
                {role === "candidate" ? (
                  <>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                      <button onClick={isTranscribing ? stopTranscription : startTranscription} style={{ flex: 1, minWidth: 140, padding: "10px", background: isTranscribing ? "rgba(248,113,113,0.15)" : "rgba(59,130,246,0.18)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, color: "#f1f5f9", cursor: "pointer", fontSize: "0.82rem" }}>
                        {isTranscribing ? "Stop transcription" : "Start speech capture"}
                      </button>
                      <button onClick={applyTranscript} disabled={!transcript.trim()} style={{ flex: 1, minWidth: 140, padding: "10px", background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", border: "none", borderRadius: 10, color: "#fff", cursor: transcript.trim() ? "pointer" : "not-allowed", fontSize: "0.82rem" }}>
                        Use transcript
                      </button>
                      <button onClick={clearTranscript} disabled={!transcript.trim()} style={{ flex: 1, minWidth: 110, padding: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, color: "#cbd5e1", cursor: transcript.trim() ? "pointer" : "not-allowed", fontSize: "0.82rem" }}>
                        Clear transcript
                      </button>
                    </div>
                    <textarea rows={4} value={transcript} readOnly placeholder="Live transcript appears here while you speak…" style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px", color: "#f1f5f9", fontSize: "0.85rem", resize: "none", outline: "none", boxSizing: "border-box", marginBottom: 10 }} />
                    <textarea rows={4} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Review or edit the transcript before submitting your answer…" style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px", color: "#f1f5f9", fontSize: "0.85rem", resize: "vertical", outline: "none", boxSizing: "border-box" }} />
                    <button onClick={submitAnswer} disabled={aiPanel.loading || !answer.trim()} style={{ width: "100%", padding: "10px", marginTop: 6, background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", border: "none", borderRadius: 10, color: "#fff", cursor: answer.trim() ? "pointer" : "not-allowed", fontSize: "0.9rem", fontWeight: 600 }}>
                      {aiPanel.loading ? "Analyzing answer…" : "Submit answer for AI analysis"}
                    </button>
                  </>
                ) : (
                  <>
                    <textarea rows={4} value={answer} onChange={e => setAnswer(e.target.value)}
                      placeholder="Type candidate's answer here to evaluate…" style={{
                        width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 8, padding: "8px 10px", color: "#f1f5f9", fontSize: "0.8rem",
                        resize: "none", outline: "none", boxSizing: "border-box",
                      }} />
                    <button onClick={submitAnswer} disabled={aiPanel.loading} style={{
                      width: "100%", padding: "8px", marginTop: 6, background: "linear-gradient(135deg,#8b5cf6,#06b6d4)",
                      border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.82rem", fontWeight: 600,
                    }}>{aiPanel.loading ? "Evaluating…" : "✓ Submit & Evaluate"}</button>
                  </>
                )}
              </div>
            )}

            {/* Evaluation */}
            {aiPanel.evaluation && aiPanel.phase === "evaluated" && (
              <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px", marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                  <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>Evaluation</span>
                  <span style={{ fontSize: "1.5rem", fontWeight: 800, color: aiPanel.evaluation.score >= 7 ? "#4ade80" : aiPanel.evaluation.score >= 4 ? "#facc15" : "#f87171" }}>
                    {aiPanel.evaluation.score}/10
                  </span>
                </div>
                {aiPanel.evaluation.strengths?.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <p style={{ fontSize: "0.7rem", color: "#4ade80", fontWeight: 600, marginBottom: 4 }}>✓ Strengths</p>
                    {aiPanel.evaluation.strengths.slice(0, 2).map((s, i) => <p key={i} style={{ fontSize: "0.78rem", color: "#94a3b8" }}>• {s}</p>)}
                  </div>
                )}
                {aiPanel.evaluation.weaknesses?.length > 0 && (
                  <div>
                    <p style={{ fontSize: "0.7rem", color: "#f87171", fontWeight: 600, marginBottom: 4 }}>✗ Gaps</p>
                    {aiPanel.evaluation.weaknesses.slice(0, 2).map((w, i) => <p key={i} style={{ fontSize: "0.78rem", color: "#94a3b8" }}>• {w}</p>)}
                  </div>
                )}
                <button onClick={() => setAiPanel(p => ({ ...p, phase: "suggestions" }))} style={{
                  width: "100%", marginTop: 10, padding: "6px", background: "linear-gradient(135deg,#8b5cf6,#06b6d4)",
                  border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.78rem",
                }}>Next Question →</button>
              </div>
            )}

            {!interviewSessionId && (
              <div style={{ background: "rgba(250,204,21,0.08)", border: "1px solid rgba(250,204,21,0.2)", borderRadius: 10, padding: "12px", textAlign: "center" }}>
                <p style={{ fontSize: "0.8rem", color: "#facc15" }}>⚠️ No AI session linked.</p>
                <p style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: 4 }}>Start from the AI Interview page first, then join this room with sessionId parameter.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
