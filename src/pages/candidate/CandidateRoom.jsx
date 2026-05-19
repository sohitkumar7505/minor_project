import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import VideoPlayer from "../../shared/VideoPlayer";
import { useWebRTC } from "../../hooks/useWebRTC";

function Btn({ icon, label, active, danger, onClick }) {
  return (
    <button onClick={onClick} title={label} style={{
      display: "flex", flexDirection: "column", alignItems: "center", gap: 5,
      padding: "12px 20px", borderRadius: 14, border: "none", cursor: "pointer",
      background: danger ? "rgba(239,68,68,0.18)" : active ? "rgba(139,92,246,0.22)" : "rgba(255,255,255,0.07)",
      color: danger ? "#f87171" : active ? "#a78bfa" : "#cbd5e1",
      transition: "all 0.2s", fontSize: "1.2rem",
    }}>
      <span>{icon}</span>
      <span style={{ fontSize: "0.65rem", fontWeight: 500 }}>{label}</span>
    </button>
  );
}

export default function CandidateRoom() {
  const { roomId } = useParams();
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const name = sp.get("name") || "Candidate";

  const [chat, setChat] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [showChat, setShowChat] = useState(true);
  const [question, setQuestion] = useState(""); // from interviewer via socket

  const {
    localStream, remoteStream, isMuted, isVideoOff, isScreenSharing,
    toggleMute, toggleVideo, toggleScreenShare, sendMessage,
  } = useWebRTC({
    roomId, role: "candidate", name,
    onMessage: (m) => setChat((c) => {
      if (!m || !m.messageId) return c.concat(m);
      if (c.some(msg => msg.messageId === m.messageId)) return c;
      return c.concat(m);
    }),
    onRoomEvent: (event, data) => {
      // Only receive: question-announced (plain text, no AI metadata)
      if (event === "question-announced") setQuestion(data.question);
    },
  });

  const handleSend = () => {
    if (!chatInput.trim()) return;
    const payload = sendMessage(chatInput.trim());
    setChat((c) => [...c, { sender: name, message: chatInput.trim(), timestamp: payload.timestamp, messageId: payload.messageId }]);
    setChatInput("");
  };

  // Auto-scroll chat when new messages arrive
  const chatRef = useRef(null);
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [chat]);

  return (
    <div style={{
      height: "100vh", background: "#060b18", color: "#f1f5f9",
      fontFamily: "Inter, sans-serif", display: "flex", flexDirection: "column", overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{ padding: "0.75rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(13,21,38,0.9)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ade80", boxShadow: "0 0 8px #4ade80" }} />
          <span style={{ fontWeight: 700 }}>Live Interview</span>
          <span style={{ fontSize: "0.75rem", color: "#475569", fontFamily: "monospace" }}>#{roomId?.slice(0, 8)}</span>
        </div>
        <span style={{ fontSize: "0.75rem", color: "#475569" }}>You are: <strong style={{ color: "#a78bfa" }}>{name}</strong></span>
      </div>

      {/* Video area */}
      <div style={{ flex: 1, display: "flex", gap: "1rem", padding: "1rem", minHeight: 0, position: "relative" }}>
        {/* Remote (interviewer) */}
        <VideoPlayer stream={remoteStream} label="Interviewer" style={{ flex: 1, minHeight: 0 }} />

        {/* Self preview */}
        <div style={{ position: "absolute", bottom: "1.5rem", right: "1.5rem", width: 180, height: 120, zIndex: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.5)" }}>
          <VideoPlayer stream={localStream} label={name} muted mirrored style={{ width: "100%", height: "100%" }} />
        </div>
      </div>

      {/* Active question banner — plain text only, no AI metadata */}
      {question && (
        <div style={{ margin: "0 1rem", background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.25)", borderRadius: 12, padding: "12px 16px", fontSize: "0.9rem", lineHeight: 1.6 }}>
          <span style={{ color: "#a78bfa", fontWeight: 600, marginRight: 8 }}>📌 Question:</span>
          {question}
        </div>
      )}

      {/* Chat panel */}
      {showChat && (
        <div ref={chatRef} style={{ maxHeight: 160, overflowY: "auto", padding: "0.5rem 1rem", display: "flex", flexDirection: "column", gap: 8 }}>
          {chat.map((m, i) => (
            <div key={i} style={{ fontSize: "0.8rem", background: m.sender === name ? 'rgba(139,92,246,0.06)' : 'transparent', padding: '6px 8px', borderRadius: 8 }}>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{m.sender} • {m.timestamp ? new Date(m.timestamp).toLocaleTimeString() : ''}</div>
              <div style={{ color: '#f1f5f9', marginTop: 4 }}>{m.message}</div>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <input value={chatInput} onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSend()}
              placeholder="Message…" style={{
                flex: 1, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: 8, padding: "8px 12px", color: "#f1f5f9", fontSize: "0.9rem", outline: "none",
              }} />
            <button onClick={handleSend} style={{ padding: "8px 14px", background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontSize: "0.9rem" }}>Send</button>
          </div>
        </div>
      )}

      {/* Controls */}
      <div style={{ padding: "0.75rem", display: "flex", justifyContent: "center", gap: "0.5rem", background: "rgba(10,15,30,0.95)", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <Btn icon={isMuted ? "🔇" : "🎙"} label={isMuted ? "Unmute" : "Mute"} active={isMuted} onClick={toggleMute} />
        <Btn icon={isVideoOff ? "🚫" : "📹"} label={isVideoOff ? "Video Off" : "Video On"} active={isVideoOff} onClick={toggleVideo} />
        <Btn icon="🖥" label={isScreenSharing ? "Stop Share" : "Share Screen"} active={isScreenSharing} onClick={toggleScreenShare} />
        <Btn icon="💬" label="Chat" active={showChat} onClick={() => setShowChat(s => !s)} />
        <Btn icon="📞" label="Leave" danger onClick={() => navigate(-1)} />
      </div>
    </div>
  );
}
