import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

const CompanyRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    companyName: "", email: "", website: "", location: "",
    industry: "", description: "", password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await axios.post("/api/company/register", formData);
      setSuccess("Company registered successfully! Logging in...");
      
      // Auto-login after registration
      await axios.post("/api/company/login", { email: formData.email, password: formData.password }, { withCredentials: true });
      
      // Redirect to dashboard
      setTimeout(() => navigate("/company/dashboard"), 1000);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    background: "var(--navy-900)",
    border: "1px solid var(--border-default)",
    borderRadius: 10,
    color: "var(--text-primary)",
    padding: "0.625rem 0.875rem 0.625rem 2.5rem",
    fontSize: "0.875rem",
    fontFamily: "inherit",
    outline: "none",
    transition: "border-color 0.15s, box-shadow 0.15s",
  };

  const fields = [
    { icon: "🏢", name: "companyName", label: "Company Name *", type: "text", placeholder: "Acme Corp", required: true },
    { icon: "✉", name: "email", label: "Company Email *", type: "email", placeholder: "hr@company.com", required: true },
    { icon: "🌐", name: "website", label: "Website", type: "text", placeholder: "https://yourcompany.com" },
    { icon: "📍", name: "location", label: "Location", type: "text", placeholder: "Bengaluru, India" },
    { icon: "🏭", name: "industry", label: "Industry", type: "text", placeholder: "Technology, Finance, Healthcare…" },
  ];

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex", alignItems: "center", justifyContent: "center",
      background: "radial-gradient(ellipse at top right, rgba(6,182,212,0.12) 0%, transparent 55%), radial-gradient(ellipse at bottom left, rgba(139,92,246,0.12) 0%, transparent 55%), var(--navy-950)",
      padding: "1.5rem",
    }}>
      <div style={{ width: "100%", maxWidth: 520 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 56, height: 56, borderRadius: 16, fontSize: "1.5rem",
            background: "linear-gradient(135deg, rgba(6,182,212,0.2), rgba(139,92,246,0.2))",
            border: "1px solid rgba(6,182,212,0.3)", marginBottom: "0.875rem",
          }}>🏢</div>
          <h1 style={{
            fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em",
            background: "linear-gradient(135deg, #f1f5f9, #67e8f9)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", marginBottom: 6,
          }}>Register your company</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
            Start hiring top AI-vetted talent today
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: "rgba(18,31,54,0.85)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 20, padding: "2rem",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
        }}>
          <form onSubmit={handleSubmit}>
            {fields.map(({ icon, name, label, type, placeholder, required }) => (
              <div key={name} style={{ marginBottom: "1rem" }}>
                <label className="form-label">{label}</label>
                <div style={{ position: "relative" }}>
                  <span style={{
                    position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                    color: "var(--text-placeholder)", pointerEvents: "none", fontSize: "0.9rem",
                  }}>{icon}</span>
                  <input
                    type={type}
                    name={name}
                    placeholder={placeholder}
                    required={required}
                    onChange={handleChange}
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = "var(--purple-500)"; e.target.style.boxShadow = "0 0 0 3px var(--purple-glow)"; }}
                    onBlur={(e) => { e.target.style.borderColor = "var(--border-default)"; e.target.style.boxShadow = "none"; }}
                  />
                </div>
              </div>
            ))}

            {/* Description textarea */}
            <div style={{ marginBottom: "1rem" }}>
              <label className="form-label">Company Description</label>
              <textarea
                name="description"
                placeholder="Tell candidates about your company culture, mission, and what makes you unique…"
                rows={3}
                onChange={handleChange}
                style={{
                  ...inputStyle,
                  paddingLeft: "0.875rem",
                  resize: "vertical",
                  minHeight: 80,
                }}
                onFocus={(e) => { e.target.style.borderColor = "var(--purple-500)"; e.target.style.boxShadow = "0 0 0 3px var(--purple-glow)"; }}
                onBlur={(e) => { e.target.style.borderColor = "var(--border-default)"; e.target.style.boxShadow = "none"; }}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: "1.25rem" }}>
              <label className="form-label">Password *</label>
              <div style={{ position: "relative" }}>
                <span style={{
                  position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                  color: "var(--text-placeholder)", pointerEvents: "none",
                }}>🔒</span>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a strong password"
                  required
                  onChange={handleChange}
                  style={{ ...inputStyle, paddingRight: "3rem" }}
                  onFocus={(e) => { e.target.style.borderColor = "var(--purple-500)"; e.target.style.boxShadow = "0 0 0 3px var(--purple-glow)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "var(--border-default)"; e.target.style.boxShadow = "none"; }}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                  position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)",
                }}>{showPassword ? "🙈" : "👁"}</button>
              </div>
            </div>

            {/* Feedback */}
            {error && (
              <div style={{
                background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
                borderRadius: 8, padding: "0.625rem 0.875rem",
                color: "var(--red-400)", fontSize: "0.8125rem", marginBottom: "1rem",
              }}>⚠️ {error}</div>
            )}
            {success && (
              <div style={{
                background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)",
                borderRadius: 8, padding: "0.625rem 0.875rem",
                color: "var(--green-400)", fontSize: "0.8125rem", marginBottom: "1rem",
              }}>✅ {success}</div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg"
              style={{ width: "100%" }}
            >
              {loading ? (
                <>
                  <span className="spin" style={{
                    width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                  }} />
                  Registering...
                </>
              ) : "Create Company Account"}
            </button>
          </form>
        </div>

        <p style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
          Already registered?{" "}
          <Link to="/" style={{ color: "var(--cyan-400)", fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default CompanyRegister;
