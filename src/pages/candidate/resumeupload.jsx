import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const ResumeUpload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const uploadResume = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("resume", file);
    try {
      const res = await axios.post("/api/candidate/resume/upload", formData);
      navigate("/candidate/register", { state: { response: res.data } });
    } catch (err) {
      alert(err.response?.data?.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const skipResume = async () => {
    try {
      const res = await axios.post("/api/candidate/create-empty");
      navigate("/candidate/register", { state: { candidateId: res.data.candidateId } });
    } catch (err) {
      alert("Could not initialize profile. Please try again.");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "radial-gradient(ellipse at top, rgba(139,92,246,0.15) 0%, transparent 60%), var(--navy-950)",
      padding: "1.5rem",
    }}>
      <div style={{ width: "100%", maxWidth: 480, position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 64, height: 64, borderRadius: 18,
            background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(6,182,212,0.2))",
            border: "1px solid rgba(139,92,246,0.3)",
            marginBottom: "1rem",
            fontSize: "1.75rem",
          }}>📄</div>
          <h1 style={{
            fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em",
            background: "linear-gradient(135deg, #f1f5f9, #a78bfa)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            marginBottom: 8,
          }}>
            Upload Your Resume
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9375rem" }}>
            Our AI will parse your resume and pre-fill your profile automatically.
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: "rgba(18,31,54,0.8)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 20,
          padding: "2rem",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
        }}>

          {/* Drop Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById("resumeInput").click()}
            style={{
              border: `2px dashed ${dragging || file ? "var(--purple-500)" : "var(--border-default)"}`,
              borderRadius: 14,
              padding: "2.5rem 1.5rem",
              textAlign: "center",
              cursor: "pointer",
              background: dragging
                ? "rgba(139,92,246,0.08)"
                : file
                ? "rgba(139,92,246,0.05)"
                : "var(--navy-900)",
              transition: "all 0.2s ease",
              marginBottom: "1.5rem",
            }}
          >
            <input
              id="resumeInput"
              type="file"
              accept=".pdf,.doc,.docx"
              style={{ display: "none" }}
              onChange={(e) => setFile(e.target.files[0])}
            />
            {file ? (
              <>
                <div style={{ fontSize: "2rem", marginBottom: 8 }}>✅</div>
                <p style={{ fontWeight: 600, color: "var(--purple-300)", marginBottom: 4 }}>
                  {file.name}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                  {(file.size / 1024).toFixed(0)} KB · Click to change
                </p>
              </>
            ) : (
              <>
                <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.6 }}>☁️</div>
                <p style={{ fontWeight: 600, color: "var(--text-secondary)", marginBottom: 4 }}>
                  Drag & drop your resume here
                </p>
                <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                  or <span style={{ color: "var(--purple-400)", fontWeight: 600 }}>browse files</span>
                </p>
                <p style={{ fontSize: "0.75rem", color: "var(--text-placeholder)", marginTop: 8 }}>
                  Supports PDF, DOC, DOCX
                </p>
              </>
            )}
          </div>

          {/* Features */}
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem",
            marginBottom: "1.5rem",
          }}>
            {[
              { icon: "⚡", label: "Auto-fills your profile" },
              { icon: "🤖", label: "AI skills extraction" },
              { icon: "📊", label: "Profile score boost" },
              { icon: "🔒", label: "Secure & private" },
            ].map(({ icon, label }) => (
              <div key={label} style={{
                display: "flex", alignItems: "center", gap: 8,
                background: "var(--navy-900)", borderRadius: 8, padding: "0.5rem 0.75rem",
                border: "1px solid var(--border-default)",
                fontSize: "0.8125rem", color: "var(--text-muted)",
              }}>
                <span>{icon}</span> {label}
              </div>
            ))}
          </div>

          {/* Upload button */}
          <button
            onClick={uploadResume}
            disabled={!file || loading}
            className="btn btn-primary btn-lg"
            style={{ width: "100%", marginBottom: "0.875rem" }}
          >
            {loading ? (
              <>
                <span className="spin" style={{
                  width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)",
                  borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                }} />
                Analyzing resume...
              </>
            ) : "Upload & Continue"}
          </button>

          {/* Divider */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.875rem" }}>
            <div style={{ flex: 1, height: 1, background: "var(--border-default)" }} />
            <span style={{ fontSize: "0.75rem", color: "var(--text-placeholder)" }}>or</span>
            <div style={{ flex: 1, height: 1, background: "var(--border-default)" }} />
          </div>

          {/* Skip button */}
          <button
            onClick={skipResume}
            className="btn btn-ghost"
            style={{ width: "100%" }}
          >
            Skip for now — fill profile manually
          </button>
        </div>

        <p style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
          Already have an account?{" "}
          <a href="/" style={{ color: "var(--purple-400)", fontWeight: 500 }}>Sign in</a>
        </p>
      </div>
    </div>
  );
};

export default ResumeUpload;
