import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

const STEPS = ["Personal Info", "Skills & Preferences", "Set Password"];

const CandidateRegister = () => {
  const navigate = useNavigate();
  const { state } = useLocation();

  const candidateId = state?.candidateId || state?.response?.candidateId;
  const parsedData = state?.response?.parsedData;

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: parsedData?.personalInfo?.name || "",
    email: parsedData?.personalInfo?.email || "",
    phone: parsedData?.personalInfo?.phone || "",
    location: parsedData?.personalInfo?.location || "",
    technicalSkills: parsedData?.skills?.technical?.join(", ") || "",
    softSkills: parsedData?.skills?.soft?.join(", ") || "",
    experienceLevel: parsedData?.professional?.experienceLevel || parsedData?.experienceLevel || "",
    domains: "",
    internshipType: "",
    password: "",
    passwordConfirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const nextStep = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  const submitForm = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.passwordConfirm) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (form.password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }
    setPasswordError("");
    setLoading(true);
    if (!candidateId) {
      setError("No candidate ID found. Please go back and start again.");
      setLoading(false);
      return;
    }
    try {
      await axios.post("/api/candidate/register", {
        candidateId,
        name: form.name,
        email: form.email,
        phone: form.phone,
        location: form.location,
        technicalSkills: form.technicalSkills.split(",").map((s) => s.trim()).filter(Boolean),
        softSkills: form.softSkills.split(",").map((s) => s.trim()).filter(Boolean),
        experienceLevel: form.experienceLevel,
        domains: form.domains.split(",").map((s) => s.trim()).filter(Boolean),
        internshipType: form.internshipType.split(",").map((s) => s.trim()).filter(Boolean),
        password: form.password,
      });
      await axios.post("/api/candidate/login", { email: form.email, password: form.password }, { withCredentials: true });
      navigate("/candidate/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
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

  const Field = ({ icon, label, name, type = "text", placeholder, children }) => (
    <div style={{ marginBottom: "1rem" }}>
      <label className="form-label">{label}</label>
      <div style={{ position: "relative" }}>
        <span style={{
          position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
          color: "var(--text-placeholder)", fontSize: "0.9rem", pointerEvents: "none",
        }}>{icon}</span>
        {children || (
          <input
            type={type}
            name={name}
            placeholder={placeholder}
            value={form[name]}
            onChange={handleChange}
            style={inputStyle}
            onFocus={(e) => { e.target.style.borderColor = "var(--purple-500)"; e.target.style.boxShadow = "0 0 0 3px var(--purple-glow)"; }}
            onBlur={(e) => { e.target.style.borderColor = "var(--border-default)"; e.target.style.boxShadow = "none"; }}
          />
        )}
      </div>
    </div>
  );

  return (
    <div style={{
      minHeight: "100vh",
      background: "radial-gradient(ellipse at top, rgba(139,92,246,0.12) 0%, transparent 55%), var(--navy-950)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem",
    }}>
      <div style={{ width: "100%", maxWidth: 560 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <h1 style={{
            fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em",
            background: "linear-gradient(135deg, #f1f5f9, #a78bfa)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            marginBottom: 6,
          }}>Create your account</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
            Step {step + 1} of {STEPS.length} — {STEPS[step]}
          </p>
        </div>

        {/* Progress bar */}
        <div style={{
          height: 4, background: "var(--navy-800)", borderRadius: 4,
          marginBottom: "1.75rem", overflow: "hidden",
        }}>
          <div style={{
            height: "100%",
            width: `${((step + 1) / STEPS.length) * 100}%`,
            background: "linear-gradient(90deg, #8b5cf6, #06b6d4)",
            borderRadius: 4, transition: "width 0.3s ease",
          }} />
        </div>

        {/* No candidateId warning */}
        {!candidateId && (
          <div style={{
            background: "rgba(250,204,21,0.1)", border: "1px solid rgba(250,204,21,0.3)",
            borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1rem",
            color: "var(--yellow-400)", fontSize: "0.8125rem",
          }}>
            ⚠️ No candidate record found.{" "}
            <button onClick={() => navigate("/candidate/resume-upload")} style={{
              background: "none", border: "none", color: "var(--yellow-400)", fontWeight: 600,
              cursor: "pointer", textDecoration: "underline",
            }}>Go back</button>{" "}
            and upload your resume or skip.
          </div>
        )}

        {/* Card */}
        <div style={{
          background: "rgba(18,31,54,0.85)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 20, padding: "2rem",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
        }}>
          <form onSubmit={step === STEPS.length - 1 ? submitForm : (e) => { e.preventDefault(); nextStep(); }}>
            {/* Error Message */}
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
                ⚠️ {error}
              </div>
            )}

            {/* Step 0 — Personal Info */}
            {step === 0 && (
              <>
                <Field icon="👤" label="Full Name *" name="name" placeholder="Your full name" />
                <Field icon="✉" label="Email *" name="email" type="email" placeholder="you@example.com" />
                <Field icon="📱" label="Phone" name="phone" placeholder="+91 98765 43210" />
                <Field icon="📍" label="Location" name="location" placeholder="City, State" />
              </>
            )}

            {/* Step 1 — Skills & Preferences */}
            {step === 1 && (
              <>
                <div style={{ marginBottom: "1rem" }}>
                  <label className="form-label">Experience Level *</label>
                  <div style={{ position: "relative" }}>
                    <span style={{
                      position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                      color: "var(--text-placeholder)", pointerEvents: "none",
                    }}>📈</span>
                    <select
                      name="experienceLevel"
                      value={form.experienceLevel}
                      onChange={handleChange}
                      required
                      style={{ ...inputStyle, appearance: "none" }}
                      onFocus={(e) => { e.target.style.borderColor = "var(--purple-500)"; }}
                      onBlur={(e) => { e.target.style.borderColor = "var(--border-default)"; }}
                    >
                      <option value="" style={{ background: "#0d1526" }}>Select level</option>
                      <option value="Fresher" style={{ background: "#0d1526" }}>Fresher</option>
                      <option value="Intermediate" style={{ background: "#0d1526" }}>Intermediate</option>
                      <option value="Advanced" style={{ background: "#0d1526" }}>Advanced</option>
                    </select>
                  </div>
                </div>
                <Field icon="⚡" label="Technical Skills (comma separated)" name="technicalSkills" placeholder="React, Node.js, Python…" />
                <Field icon="💬" label="Soft Skills (comma separated)" name="softSkills" placeholder="Communication, Leadership…" />
                <Field icon="🎯" label="Preferred Domains (comma separated)" name="domains" placeholder="AI, Web, Cybersecurity…" />
                <Field icon="🏢" label="Internship Type (comma separated)" name="internshipType" placeholder="Remote, Onsite, Hybrid" />
              </>
            )}

            {/* Step 2 — Password */}
            {step === 2 && (
              <>
                <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.25rem" }}>
                  Set a strong password to secure your account.
                </p>
                <div style={{ marginBottom: "1rem" }}>
                  <label className="form-label">Password *</label>
                  <div style={{ position: "relative" }}>
                    <span style={{
                      position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                      color: "var(--text-placeholder)", pointerEvents: "none",
                    }}>🔒</span>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Min. 6 characters"
                      value={form.password}
                      onChange={handleChange}
                      required
                      minLength={6}
                      style={{ ...inputStyle, paddingRight: "3rem" }}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                      position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                      background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)",
                    }}>{showPassword ? "🙈" : "👁"}</button>
                  </div>
                </div>
                <div style={{ marginBottom: "1rem" }}>
                  <label className="form-label">Confirm Password *</label>
                  <div style={{ position: "relative" }}>
                    <span style={{
                      position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                      color: "var(--text-placeholder)", pointerEvents: "none",
                    }}>🔒</span>
                    <input
                      type={showConfirm ? "text" : "password"}
                      name="passwordConfirm"
                      placeholder="Repeat your password"
                      value={form.passwordConfirm}
                      onChange={handleChange}
                      required
                      style={{ ...inputStyle, paddingRight: "3rem" }}
                    />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{
                      position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                      background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)",
                    }}>{showConfirm ? "🙈" : "👁"}</button>
                  </div>
                </div>
                {passwordError && (
                  <p className="form-error" style={{ marginBottom: "0.75rem" }}>⚠️ {passwordError}</p>
                )}
              </>
            )}

            {/* Navigation */}
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
              {step > 0 && (
                <button type="button" onClick={prevStep} className="btn btn-ghost" style={{ flex: 1 }}>
                  ← Back
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !candidateId}
                className="btn btn-primary"
                style={{ flex: 2 }}
              >
                {loading ? (
                  <>
                    <span className="spin" style={{
                      width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)",
                      borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                    }} />
                    Creating account...
                  </>
                ) : step === STEPS.length - 1 ? "Complete Registration ✓" : "Continue →"}
              </button>
            </div>
          </form>
        </div>

        <p style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
          Already have an account?{" "}
          <a href="/" style={{ color: "var(--purple-400)", fontWeight: 500 }}>Sign in</a>
        </p>
      </div>
    </div>
  );
};

export default CandidateRegister;
