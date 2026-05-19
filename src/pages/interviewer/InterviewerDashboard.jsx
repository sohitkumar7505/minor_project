import { useState, useRef, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import VideoPlayer from "../../shared/VideoPlayer";
import { useWebRTC } from "../../hooks/useWebRTC";

// ── Sub-components ────────────────────────────────────────────────────────────
function Badge({ label, color = "#a78bfa", bg = "rgba(139,92,246,0.15)" }) {
  return <span style={{ fontSize: "0.65rem", padding: "2px 8px", borderRadius: 20, background: bg, color, fontWeight: 600 }}>{label}</span>;
}

function ScoreBar({ label, score }) {
  const color = score >= 8 ? "#4ade80" : score >= 5 ? "#facc15" : "#f87171";
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{label}</span>
        <span style={{ fontSize: "0.75rem", fontWeight: 700, color }}>{score}/10</span>
      </div>
      <div style={{ height: 5, borderRadius: 10, background: "rgba(255,255,255,0.07)" }}>
        <div style={{ height: "100%", borderRadius: 10, width: `${score * 10}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, transition: "width 0.6s ease" }} />
      </div>
    </div>
  );
}

function SectionCard({ title, icon, children, accent = "#8b5cf6" }) {
  return (
    <div style={{ background: "rgba(13,21,38,0.8)", border: `1px solid ${accent}22`, borderRadius: 14, padding: "1rem", marginBottom: "0.75rem" }}>
      <p style={{ fontSize: "0.72rem", color: accent, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "0.75rem" }}>{icon} {title}</p>
      {children}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function InterviewerDashboard() {
  const { roomId } = useParams();
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const name = sp.get("name") || "Interviewer";
  const sessionId = sp.get("sessionId") || "";

  // AI state
  const [suggestions, setSuggestions] = useState([]);
  const [currentQ, setCurrentQ] = useState("");
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [scores, setScores] = useState({ communication: 0, confidence: 0, technical: 0, correctness: 0 });
  const [history, setHistory] = useState([]);
  const [phase, setPhase] = useState("suggestions"); // suggestions | answering | evaluated
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [instruction, setInstruction] = useState("");
  const [notes, setNotes] = useState("");
  const [redFlags, setRedFlags] = useState([]);
  const [activeTab, setActiveTab] = useState("ai"); // ai | notes | chat | history

  // Chat
  const [chat, setChat] = useState([]);
  const [chatInput, setChatInput] = useState("");

  const {
    localStream, remoteStream, isMuted, isVideoOff, isScreenSharing,
    toggleMute, toggleVideo, toggleScreenShare, sendMessage, socket,
  } = useWebRTC({
    roomId, role: "interviewer", name,
    onMessage: (m) => setChat((c) => {
      if (!m || !m.messageId) return c.concat(m);
      if (c.some(msg => msg.messageId === m.messageId)) return c;
      return c.concat(m);
    }),
    onRoomEvent: () => {},
  });

  const api = async (fn) => {
    setError(""); setLoading(true);
    try { await fn(); } catch (e) { setError(e.response?.data?.error || e.message || "Request failed"); }
    setLoading(false);
  };

  // Announce question text to candidate via socket (no AI metadata)
  const announceQuestion = (questionText) => {
    socket?.emit("ai-question-select", { roomId, questionText });
    setCurrentQ(questionText);
    setPhase("answering");
    setAnswer("");
    setEvaluation(null);
  };

  const selectQuestion = (q) => announceQuestion(q.question);

  const submitAnswer = () => api(async () => {
    if (!answer.trim()) return;
    const res = await axios.post("/api/ai-interview/answer", {
      interviewSessionId: sessionId, action: "answer", answer: answer.trim(),
    }, { withCredentials: true });

    const ev = res.data.evaluation;
    setEvaluation(ev);
    setHistory(h => [...h, { question: currentQ, answer: answer.trim(), evaluation: ev }]);

    // Compute metric scores from evaluation
    if (ev) {
      const s = ev.score || 0;
      setScores({
        technical: s,
        communication: ev.confidence_level === "high" ? 8 : ev.confidence_level === "medium" ? 5 : 3,
        confidence: ev.confidence_level === "high" ? 9 : ev.confidence_level === "medium" ? 6 : 3,
        correctness: ev.technical_depth === "deep" || ev.technical_depth === "expert" ? s : Math.max(0, s - 2),
      });

      // Auto-detect red flags
      const flags = [];
      if (s < 4) flags.push("⚠ Low score — unclear or incorrect answer");
      if (ev.technical_depth === "surface") flags.push("⚠ Surface-level answer — no depth shown");
      if (ev.confidence_level === "low") flags.push("⚠ Low confidence detected");
      if (flags.length) setRedFlags(f => [...f, ...flags]);

      // Emit private score update to interviewer sockets only
      socket?.emit("score-update", { roomId, score: ev.score });
    }

    if (res.data.status === "next_round" && res.data.suggestions) {
      setSuggestions(res.data.suggestions);
    }
    setPhase("evaluated");
  });

  const applyInstruction = () => api(async () => {
    if (!instruction.trim()) return;
    socket?.emit("ai-instruction", { roomId, instruction });
    const res = await axios.post("/api/ai-interview/answer", {
      interviewSessionId: sessionId, action: "instruct", instruction: instruction.trim(),
    }, { withCredentials: true });
    if (res.data.suggestions) setSuggestions(res.data.suggestions);
    setInstruction("");
    setPhase("suggestions");
  });

  const endInterview = () => api(async () => {
    await axios.post("/api/ai-interview/answer", {
      interviewSessionId: sessionId, action: "end",
    }, { withCredentials: true });
    navigate(`/ai-interview?finished=${sessionId}`);
  });

  const handleChat = () => {
    if (!chatInput.trim()) return;
    const payload = sendMessage(chatInput.trim());
    setChat(c => [...c, { sender: name, message: chatInput.trim(), timestamp: payload.timestamp, messageId: payload.messageId }]);
    setChatInput("");
  };

  const chatRef = useRef(null);
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [chat]);

  const TABS = [
    { id: "ai", label: "🤖 AI Panel" },
    { id: "notes", label: "📝 Notes" },
    { id: "chat", label: "💬 Chat" },
    { id: "history", label: "📋 History" },
  ];

  const tabStyle = (id) => ({
    padding: "6px 14px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: "0.75rem", fontWeight: 600,
    background: activeTab === id ? "rgba(139,92,246,0.25)" : "transparent",
    color: activeTab === id ? "#a78bfa" : "#475569",
  });

  return (
    <div style={{ height: "100vh", background: "#060b18", color: "#f1f5f9", fontFamily: "Inter, sans-serif", display: "flex", flexDirection: "column", overflow: "hidden" }}>

      {/* Header */}
      <div style={{ padding: "0.65rem 1.25rem", display: "flex", alignItems: "center", gap: 12, borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(10,15,30,0.95)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ade80", boxShadow: "0 0 8px #4ade80" }} />
          <span style={{ fontWeight: 700 }}>Interviewer Dashboard</span>
          <span style={{ fontSize: "0.7rem", color: "#475569", fontFamily: "monospace" }}>#{roomId?.slice(0, 8)}</span>
        </div>
        <Badge label="🔒 Private Mode" color="#f87171" bg="rgba(248,113,113,0.12)" />
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button onClick={() => {
            navigator.clipboard.writeText(`${window.location.origin}/interview/candidate/${roomId}?name=Candidate`);
            alert("Candidate link copied!");
          }} style={{ padding: "5px 14px", background: "rgba(6,182,212,0.15)", border: "1px solid rgba(6,182,212,0.3)", borderRadius: 8, color: "#67e8f9", cursor: "pointer", fontSize: "0.75rem" }}>
            Copy Candidate Link
          </button>
          <button onClick={endInterview} style={{ padding: "5px 14px", background: "rgba(248,113,113,0.15)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 8, color: "#f87171", cursor: "pointer", fontSize: "0.75rem" }}>
            End Interview
          </button>
        </div>
      </div>

      {/* Main layout */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, overflow: "hidden" }}>

        {/* Left: Video + Controls */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "0.75rem", gap: "0.75rem", minWidth: 0 }}>

          {/* Candidate video (main) */}
          <div style={{ flex: 1, position: "relative", minHeight: 0 }}>
            <VideoPlayer stream={remoteStream} label="Candidate" style={{ width: "100%", height: "100%" }} />
            {/* Self (small) */}
            <div style={{ position: "absolute", bottom: 10, right: 10, width: 160, height: 100, boxShadow: "0 4px 20px rgba(0,0,0,0.5)", borderRadius: 10, overflow: "hidden" }}>
              <VideoPlayer stream={localStream} label={name} muted mirrored style={{ width: "100%", height: "100%" }} />
            </div>
          </div>

          {/* Active question display */}
          {currentQ && (
            <div style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 10, padding: "10px 14px" }}>
              <span style={{ fontSize: "0.7rem", color: "#a78bfa", fontWeight: 600 }}>ANNOUNCED TO CANDIDATE: </span>
              <span style={{ fontSize: "0.85rem" }}>{currentQ}</span>
            </div>
          )}

          {/* Video controls */}
          <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
            {[
              { icon: isMuted ? "🔇" : "🎙", label: isMuted ? "Unmute" : "Mute", active: isMuted, fn: toggleMute },
              { icon: isVideoOff ? "🚫" : "📹", label: "Video", active: isVideoOff, fn: toggleVideo },
              { icon: "🖥", label: "Screen", active: isScreenSharing, fn: toggleScreenShare },
            ].map(({ icon, label, active, fn }) => (
              <button key={label} onClick={fn} title={label} style={{
                padding: "10px 18px", borderRadius: 12, border: "none", cursor: "pointer", fontSize: "1rem",
                background: active ? "rgba(139,92,246,0.22)" : "rgba(255,255,255,0.06)",
                color: active ? "#a78bfa" : "#94a3b8",
              }}>{icon} <span style={{ fontSize: "0.68rem" }}>{label}</span></button>
            ))}
          </div>

          {/* Metric scores */}
          {(scores.technical > 0) && (
            <div style={{ background: "rgba(13,21,38,0.8)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "12px" }}>
              <p style={{ fontSize: "0.7rem", color: "#64748b", fontWeight: 600, marginBottom: 10 }}>📊 REAL-TIME CANDIDATE METRICS</p>
              <ScoreBar label="Technical Skill" score={scores.technical} />
              <ScoreBar label="Communication" score={scores.communication} />
              <ScoreBar label="Confidence" score={scores.confidence} />
              <ScoreBar label="Correctness" score={scores.correctness} />
            </div>
          )}
        </div>

        {/* Right: AI Panel */}
        <div style={{ width: 400, borderLeft: "1px solid rgba(255,255,255,0.07)", display: "flex", flexDirection: "column", overflow: "hidden", background: "rgba(8,13,26,0.95)" }}>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, padding: "0.5rem 0.75rem", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(10,15,30,0.9)" }}>
            {TABS.map(t => <button key={t.id} onClick={() => setActiveTab(t.id)} style={tabStyle(t.id)}>{t.label}</button>)}
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "0.875rem" }}>
            {error && <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.25)", borderRadius: 8, padding: "8px 12px", fontSize: "0.78rem", color: "#f87171", marginBottom: 10 }}>⚠ {error}</div>}

            {/* ── AI Panel ── */}
            {activeTab === "ai" && (
              <>
                {/* Instruction bar */}
                <SectionCard title="AI Instruction" icon="🎛" accent="#06b6d4">
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
                    {["Ask easier", "Go harder", "System design", "Follow-up Redis", "Test React skills", "Behavioral round"].map(q => (
                      <button key={q} onClick={() => setInstruction(q)} style={{
                        padding: "3px 10px", fontSize: "0.68rem", borderRadius: 20, cursor: "pointer",
                        background: instruction === q ? "rgba(6,182,212,0.2)" : "rgba(255,255,255,0.05)",
                        border: `1px solid ${instruction === q ? "rgba(6,182,212,0.4)" : "rgba(255,255,255,0.08)"}`,
                        color: instruction === q ? "#67e8f9" : "#64748b",
                      }}>{q}</button>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input value={instruction} onChange={e => setInstruction(e.target.value)}
                      placeholder="Custom instruction…" style={{
                        flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 8, padding: "6px 10px", color: "#f1f5f9", fontSize: "0.78rem", outline: "none",
                      }} />
                    <button onClick={applyInstruction} disabled={loading} style={{ padding: "6px 12px", background: "linear-gradient(135deg,#06b6d4,#8b5cf6)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.75rem", fontWeight: 600 }}>Apply</button>
                  </div>
                </SectionCard>

                {/* Question suggestions */}
                {(phase === "suggestions" || phase === "evaluated") && suggestions.length > 0 && (
                  <SectionCard title="AI Suggested Questions" icon="💡" accent="#8b5cf6">
                    {suggestions.map((s, i) => (
                      <button key={i} onClick={() => selectQuestion(s)} disabled={loading} style={{
                        width: "100%", textAlign: "left", background: "rgba(139,92,246,0.06)",
                        border: "1px solid rgba(139,92,246,0.15)", borderRadius: 10, padding: "10px 12px",
                        marginBottom: 7, cursor: "pointer", color: "#f1f5f9", fontSize: "0.82rem", lineHeight: 1.5,
                      }}>
                        <span style={{ color: "#a78bfa", fontWeight: 600 }}>#{i + 1} </span>{s.question}
                        <div style={{ display: "flex", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
                          <Badge label={s.category} /><Badge label={s.difficulty} color="#67e8f9" bg="rgba(6,182,212,0.12)" />
                          {s.focus_concepts?.slice(0, 2).map((c, j) => <Badge key={j} label={c} color="#94a3b8" bg="rgba(255,255,255,0.07)" />)}
                        </div>
                      </button>
                    ))}
                  </SectionCard>
                )}

                {/* Answer input */}
                {phase === "answering" && (
                  <SectionCard title="Candidate Answer" icon="✍" accent="#22c55e">
                    <textarea rows={5} value={answer} onChange={e => setAnswer(e.target.value)}
                      placeholder="Type candidate's answer to evaluate…" style={{
                        width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 8, padding: "8px 10px", color: "#f1f5f9", fontSize: "0.8rem",
                        resize: "none", outline: "none", boxSizing: "border-box", fontFamily: "inherit",
                      }} />
                    <button onClick={submitAnswer} disabled={loading || !answer.trim()} style={{
                      width: "100%", marginTop: 8, padding: "8px", background: "linear-gradient(135deg,#22c55e,#06b6d4)",
                      border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700,
                    }}>{loading ? "⟳ Evaluating…" : "✓ Evaluate Answer"}</button>
                  </SectionCard>
                )}

                {/* Evaluation (private to interviewer) */}
                {evaluation && phase === "evaluated" && (
                  <SectionCard title="AI Evaluation (Private)" icon="📊" accent="#f59e0b">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div>
                        <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Overall Score</span>
                        <div style={{ fontSize: "2rem", fontWeight: 800, color: evaluation.score >= 7 ? "#4ade80" : evaluation.score >= 4 ? "#facc15" : "#f87171", lineHeight: 1 }}>{evaluation.score}/10</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <Badge label={evaluation.final_verdict} color={evaluation.final_verdict === "Strong" ? "#4ade80" : evaluation.final_verdict === "Intermediate" ? "#facc15" : "#f87171"} bg="rgba(255,255,255,0.07)" />
                        <div style={{ fontSize: "0.7rem", color: "#64748b", marginTop: 4 }}>Depth: {evaluation.technical_depth}</div>
                      </div>
                    </div>
                    {evaluation.strengths?.length > 0 && <div style={{ marginBottom: 8 }}><p style={{ fontSize: "0.7rem", color: "#4ade80", fontWeight: 700, marginBottom: 4 }}>✓ STRENGTHS</p>{evaluation.strengths.map((s, i) => <p key={i} style={{ fontSize: "0.78rem", color: "#94a3b8", marginBottom: 3 }}>• {s}</p>)}</div>}
                    {evaluation.weaknesses?.length > 0 && <div style={{ marginBottom: 8 }}><p style={{ fontSize: "0.7rem", color: "#f87171", fontWeight: 700, marginBottom: 4 }}>✗ GAPS</p>{evaluation.weaknesses.map((w, i) => <p key={i} style={{ fontSize: "0.78rem", color: "#94a3b8", marginBottom: 3 }}>• {w}</p>)}</div>}
                    {evaluation.missing_concepts?.length > 0 && <div><p style={{ fontSize: "0.7rem", color: "#f59e0b", fontWeight: 700, marginBottom: 4 }}>⚡ MISSING CONCEPTS</p>{evaluation.missing_concepts.map((c, i) => <Badge key={i} label={c} color="#fbbf24" bg="rgba(245,158,11,0.12)" />)}</div>}
                    {evaluation.communication_feedback && <p style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 10, padding: "8px", background: "rgba(255,255,255,0.03)", borderRadius: 8, lineHeight: 1.5 }}>💬 {evaluation.communication_feedback}</p>}
                    <button onClick={() => { setPhase("suggestions"); setEvaluation(null); }} style={{ width: "100%", marginTop: 10, padding: "7px", background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>Next Question →</button>
                  </SectionCard>
                )}

                {/* Red Flags */}
                {redFlags.length > 0 && (
                  <SectionCard title="Red Flags" icon="🚩" accent="#f87171">
                    {redFlags.map((f, i) => <p key={i} style={{ fontSize: "0.78rem", color: "#f87171", marginBottom: 4 }}>{f}</p>)}
                  </SectionCard>
                )}
              </>
            )}

            {/* ── Notes Tab ── */}
            {activeTab === "notes" && (
              <div>
                <p style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 600, marginBottom: 8 }}>PRIVATE INTERVIEW NOTES</p>
                <textarea rows={16} value={notes} onChange={e => setNotes(e.target.value)}
                  placeholder="Add private notes about the candidate…&#10;&#10;• Strengths observed&#10;• Concerns&#10;• Hiring recommendation"
                  style={{
                    width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 10, padding: "10px 12px", color: "#f1f5f9", fontSize: "0.82rem",
                    resize: "none", outline: "none", boxSizing: "border-box", fontFamily: "inherit", lineHeight: 1.7,
                  }} />
              </div>
            )}

            {/* ── Chat Tab ── */}
            {activeTab === "chat" && (
              <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
                <div ref={chatRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
                  {chat.map((m, i) => (
                    <div key={i} style={{ fontSize: "0.9rem", padding: "8px 10px", background: "rgba(255,255,255,0.02)", borderRadius: 8 }}>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{m.sender} • {m.timestamp ? new Date(m.timestamp).toLocaleTimeString() : ''}</div>
                      <div style={{ color: '#f1f5f9', marginTop: 6 }}>{m.message}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === "Enter" && handleChat()}
                    placeholder="Message candidate…" style={{ flex: 1, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, padding: "8px 12px", color: "#f1f5f9", fontSize: "0.9rem", outline: "none" }} />
                  <button onClick={handleChat} style={{ padding: "8px 14px", background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.9rem" }}>Send</button>
                </div>
              </div>
            )}

            {/* ── History Tab ── */}
            {activeTab === "history" && (
              <div>
                <p style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 600, marginBottom: 10 }}>INTERVIEW HISTORY ({history.length} rounds)</p>
                {history.length === 0 && <p style={{ fontSize: "0.82rem", color: "#475569" }}>No rounds completed yet.</p>}
                {history.map((h, i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
                    <p style={{ fontSize: "0.7rem", color: "#64748b", marginBottom: 4 }}>Round {i + 1}</p>
                    <p style={{ fontSize: "0.8rem", color: "#a78bfa", marginBottom: 6 }}>{h.question}</p>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: "1rem", fontWeight: 800, color: h.evaluation?.score >= 7 ? "#4ade80" : "#facc15" }}>{h.evaluation?.score}/10</span>
                      <Badge label={h.evaluation?.final_verdict || "N/A"} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
