import { useState } from "react";
import axios from "axios";

export default function ScheduleInterviewModal({ onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [formData, setFormData] = useState({
    candidateName: "",
    candidateEmail: "",
    type: "Full Stack",
    difficulty: "medium",
    githubUrl: "",
    leetcodeUsername: "",
    jobDescription: "",
  });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await axios.post("/api/ai-interview/schedule", formData, { withCredentials: true });
      onSuccess(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to schedule interview.");
    } finally {
      setLoading(false);
    }
  };

  const inp = { width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 12px", color: "#f1f5f9", fontSize: "0.875rem", outline: "none", boxSizing: "border-box" };
  const label = { display: "block", fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600, marginBottom: 4 };

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999
    }}>
      <div style={{
        background: "var(--navy-900)", border: "1px solid var(--border-default)",
        borderRadius: 16, width: "100%", maxWidth: 500, padding: "1.5rem",
        boxShadow: "0 20px 40px rgba(0,0,0,0.5)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>Schedule AI Interview</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1.25rem" }}>✕</button>
        </div>

        {error && <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 8, padding: "8px 12px", color: "#f87171", fontSize: "0.8rem", marginBottom: "1rem" }}>⚠ {error}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={label}>Candidate Name</label>
              <input name="candidateName" value={formData.candidateName} onChange={handleChange} required style={inp} placeholder="John Doe" />
            </div>
            <div>
              <label style={label}>Candidate Email</label>
              <input name="candidateEmail" type="email" value={formData.candidateEmail} onChange={handleChange} required style={inp} placeholder="john@example.com" />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label style={label}>Interview Type</label>
              <select name="type" value={formData.type} onChange={handleChange} style={inp}>
                <option value="Full Stack">Full Stack</option>
                <option value="Frontend">Frontend</option>
                <option value="Backend">Backend</option>
                <option value="DSA">DSA</option>
                <option value="System Design">System Design</option>
              </select>
            </div>
            <div>
              <label style={label}>Difficulty</label>
              <select name="difficulty" value={formData.difficulty} onChange={handleChange} style={inp}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
                <option value="adaptive">Adaptive</option>
              </select>
            </div>
          </div>

          <div>
            <label style={label}>GitHub URL (Optional)</label>
            <input name="githubUrl" value={formData.githubUrl} onChange={handleChange} style={inp} placeholder="https://github.com/username/repo" />
          </div>

          <div>
            <label style={label}>LeetCode Username (Optional)</label>
            <input name="leetcodeUsername" value={formData.leetcodeUsername} onChange={handleChange} style={inp} placeholder="username" />
          </div>

          <div>
            <label style={label}>Job Description Context (Optional)</label>
            <textarea name="jobDescription" value={formData.jobDescription} onChange={handleChange} rows={3} style={{ ...inp, resize: "none" }} placeholder="Paste JD or specific topics to focus on..." />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "1rem" }}>
            <button type="button" onClick={onClose} disabled={loading} style={{ padding: "8px 16px", borderRadius: 8, background: "rgba(255,255,255,0.05)", border: "none", color: "#fff", cursor: "pointer" }}>Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: "8px 16px" }}>
              {loading ? "Scheduling..." : "Generate Interview Link"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
