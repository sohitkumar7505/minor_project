import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Zap
} from "lucide-react";

const Login = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState("candidate");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const url = role === "candidate" ? "/api/candidate/login" : "/api/company/login";
      await axios.post(url, { email, password }, { withCredentials: true });
      navigate(role === "candidate" ? "/candidate/dashboard" : "/company/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundImage: "linear-gradient(rgba(3, 7, 18, 0.82), rgba(3, 7, 18, 0.92)), url('/ai_interview_bg.png')",
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundAttachment: "fixed",
      padding: "1.5rem",
    }}>
      {/* Floating orbs */}
      <div style={{
        position: "fixed", top: "15%", left: "10%", width: 300, height: 300,
        background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)",
        borderRadius: "50%", pointerEvents: "none",
      }} />
      <div style={{
        position: "fixed", bottom: "10%", right: "8%", width: 250, height: 250,
        background: "radial-gradient(circle, rgba(6,182,212,0.1) 0%, transparent 70%)",
        borderRadius: "50%", pointerEvents: "none",
      }} />

      <div style={{ width: "100%", maxWidth: 440, position: "relative", zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 52, height: 52, borderRadius: 14,
            background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
            marginBottom: "1rem", boxShadow: "0 0 30px rgba(139,92,246,0.35)",
            color: "#fff",
          }}>
            <Zap size={24} fill="white" />
          </div>
          <h1 style={{
            fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-0.03em",
            background: "linear-gradient(135deg, #f1f5f9, #a78bfa)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>InternAI</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: 4 }}>
            AI-powered internship platform
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: "rgba(13,21,38,0.7)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.06)",
          borderRadius: 20,
          padding: "2rem",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
        }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>
            Welcome back
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
            Sign in to your account
          </p>

          {/* Role Toggle */}
          <div style={{
            display: "flex",
            background: "var(--navy-900)",
            borderRadius: 10,
            padding: 4,
            marginBottom: "1.5rem",
            border: "1px solid var(--border-default)",
          }}>
            {["candidate", "company"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                style={{
                  flex: 1,
                  padding: "0.5rem",
                  borderRadius: 8,
                  border: "none",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  fontFamily: "inherit",
                  transition: "all 0.2s ease",
                  background: role === r
                    ? "linear-gradient(135deg, #8b5cf6, #06b6d4)"
                    : "transparent",
                  color: role === r ? "#fff" : "var(--text-muted)",
                  boxShadow: role === r ? "0 2px 12px rgba(139,92,246,0.3)" : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                {r === "candidate" ? <GraduationCap size={16} /> : <Building2 size={16} />}
                <span>{r === "candidate" ? "Candidate" : "Company"}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin}>
            {/* Email */}
            <div style={{ marginBottom: "1rem" }}>
              <label className="form-label">Email address</label>
              <div style={{ position: "relative" }}>
                <span style={{
                  position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                  color: "var(--text-placeholder)", display: "flex", alignItems: "center",
                }}>
                  <Mail size={16} />
                </span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  required
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-base"
                  style={{ paddingLeft: "2.5rem" }}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: "1.25rem" }}>
              <label className="form-label">Password</label>
              <div style={{ position: "relative" }}>
                <span style={{
                  position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                  color: "var(--text-placeholder)", display: "flex", alignItems: "center",
                }}>
                  <Lock size={16} />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  required
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-base"
                  style={{ paddingLeft: "2.5rem", paddingRight: "3rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                    background: "none", border: "none", cursor: "pointer",
                    color: "var(--text-muted)", display: "flex", alignItems: "center",
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: "rgba(239,68,68,0.1)",
                border: "1px solid rgba(239,68,68,0.3)",
                borderRadius: 8, padding: "0.625rem 0.875rem",
                color: "var(--red-400)", fontSize: "0.8125rem",
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
              }}>
                <AlertCircle size={16} style={{ marginRight: 6, flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg"
              style={{ width: "100%", marginBottom: "1.5rem" }}
            >
              {loading ? (
                <>
                  <span className="spin" style={{
                    width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                  }} />
                  Signing in...
                </>
              ) : `Sign in as ${role === "candidate" ? "Candidate" : "Company"}`}
            </button>

            {/* Register links */}
            <div style={{
              display: "flex", justifyContent: "space-between",
              paddingTop: "1rem",
              borderTop: "1px solid var(--border-default)",
            }}>
              <Link
                to="/candidate/resume-upload"
                style={{
                  fontSize: "0.8125rem", color: "var(--text-muted)",
                  transition: "color 0.15s",
                }}
                onMouseOver={e => e.target.style.color = "var(--purple-400)"}
                onMouseOut={e => e.target.style.color = "var(--text-muted)"}
              >
                Register as Candidate →
              </Link>
              <Link
                to="/company/register"
                style={{
                  fontSize: "0.8125rem", color: "var(--text-muted)",
                  transition: "color 0.15s",
                }}
                onMouseOver={e => e.target.style.color = "var(--cyan-400)"}
                onMouseOut={e => e.target.style.color = "var(--text-muted)"}
              >
                Register as Company →
              </Link>
            </div>
          </form>
        </div>

        <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
};

export default Login;
