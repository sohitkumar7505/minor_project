import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

export default function CandidateJoin() {
  const { secureToken } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("verifying");
  const [error, setError] = useState(null);
  const [interviewDetails, setInterviewDetails] = useState(null);

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const res = await axios.get(`/api/ai-interview/join/${secureToken}`);
        if (res.data.success) {
          setStatus("ready");
          setInterviewDetails(res.data);
        }
      } catch (err) {
        setStatus("error");
        setError(err.response?.data?.error || "Invalid or expired interview link.");
      }
    };
    verifyToken();
  }, [secureToken]);

  const handleJoin = async () => {
    try {
      // Request media permissions before entering the room
      await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      navigate(`/interview/candidate/${interviewDetails.roomId}?name=${encodeURIComponent(interviewDetails.candidateName || "Candidate")}&socketToken=${interviewDetails.socketToken}`);
    } catch (err) {
      alert("You must grant camera and microphone permissions to join the interview.");
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--navy-950)", color: "var(--text-primary)", fontFamily: "Inter, sans-serif"
    }}>
      <div style={{
        background: "var(--navy-900)", padding: "2.5rem", borderRadius: 16, width: "100%", maxWidth: 440,
        boxShadow: "0 20px 40px rgba(0,0,0,0.4)", border: "1px solid var(--border-default)", textAlign: "center"
      }}>
        
        {status === "verifying" && (
          <div>
            <div style={{ margin: "0 auto 1.5rem", width: 40, height: 40, border: "3px solid rgba(139,92,246,0.3)", borderTopColor: "var(--purple-400)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
            <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: 8 }}>Verifying Secure Link</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Please wait while we set up your session...</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {status === "error" && (
          <div>
            <div style={{ fontSize: "3rem", marginBottom: 16 }}>🔒</div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#f87171", marginBottom: 8 }}>Access Denied</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: 24 }}>{error}</p>
            <button onClick={() => window.location.href = "/"} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", padding: "8px 16px", borderRadius: 8, cursor: "pointer" }}>Return Home</button>
          </div>
        )}

        {status === "ready" && interviewDetails && (
          <div className="fade-in">
            <div style={{ width: 64, height: 64, background: "rgba(6,182,212,0.1)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", margin: "0 auto 1.5rem", color: "var(--cyan-400)" }}>
              📹
            </div>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 800, marginBottom: 8 }}>{interviewDetails.type} Interview</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "2rem" }}>
              Welcome, <strong style={{ color: "#fff" }}>{interviewDetails.candidateName || "Candidate"}</strong>. Your interviewer is waiting for you in the secure room.
            </p>
            
            <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "12px", marginBottom: "2rem", textAlign: "left", fontSize: "0.85rem", color: "var(--text-muted)" }}>
              <ul style={{ paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                <li>Have your camera and microphone ready.</li>
                <li>Ensure you are in a quiet environment.</li>
                <li>Do not refresh the page during the interview.</li>
              </ul>
            </div>

            <button onClick={handleJoin} className="btn btn-primary" style={{ width: "100%", padding: "12px", fontSize: "1rem" }}>
              Grant Permissions & Join
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
