import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";

const CreateInternship = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "", location: "", stipend: "", internshipType: "",
    durationMonths: "", description: "", category: "", deadline: "",
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(""); setSuccess("");
    try {
      await axios.post("/api/company/jobs/create", form, { withCredentials: true });
      setSuccess("Internship posted successfully! 🎉");
      setTimeout(() => navigate("/company/jobs"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create internship");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%", background: "var(--navy-900)", border: "1px solid var(--border-default)",
    borderRadius: 10, color: "var(--text-primary)", padding: "0.625rem 0.875rem",
    fontSize: "0.875rem", fontFamily: "inherit", outline: "none", transition: "border-color 0.15s",
  };
  const focus = (e) => { e.target.style.borderColor = "var(--purple-500)"; e.target.style.boxShadow = "0 0 0 3px var(--purple-glow)"; };
  const blur = (e) => { e.target.style.borderColor = "var(--border-default)"; e.target.style.boxShadow = "none"; };

  return (
    <div className="dashboard-layout">
      <CompanyNavbar />
      <div className="dashboard-content">
        <div style={{ maxWidth: 640, margin: "0 auto" }}>

          <div style={{ marginBottom: "1.75rem" }}>
            <h2 style={{
              fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.03em",
              background: "linear-gradient(135deg, var(--text-primary), var(--cyan-300))",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>Post a New Internship</h2>
            <p style={{ color: "var(--text-muted)", marginTop: 4, fontSize: "0.875rem" }}>
              Fill in the details to attract the best candidates.
            </p>
          </div>

          <div style={{
            background: "var(--navy-800)", border: "1px solid var(--border-default)",
            borderRadius: 16, padding: "2rem",
          }}>
            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <label className="form-label">Job Title *</label>
                  <input name="title" placeholder="Frontend Developer Intern" required value={form.title} onChange={handleChange} style={inputStyle} onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="form-label">Location *</label>
                  <input name="location" placeholder="Bengaluru / Remote" required value={form.location} onChange={handleChange} style={inputStyle} onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="form-label">Monthly Stipend (₹) *</label>
                  <input name="stipend" type="number" placeholder="15000" required value={form.stipend} onChange={handleChange} style={inputStyle} onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="form-label">Duration (months) *</label>
                  <input name="durationMonths" type="number" placeholder="3" required value={form.durationMonths} onChange={handleChange} style={inputStyle} onFocus={focus} onBlur={blur} />
                </div>
                <div>
                  <label className="form-label">Internship Type *</label>
                  <select name="internshipType" required value={form.internshipType} onChange={handleChange} style={{ ...inputStyle, appearance: "none" }} onFocus={focus} onBlur={blur}>
                    <option value="" style={{ background: "#0d1526" }}>Select type</option>
                    <option value="Remote" style={{ background: "#0d1526" }}>Remote</option>
                    <option value="Onsite" style={{ background: "#0d1526" }}>Onsite</option>
                    <option value="Hybrid" style={{ background: "#0d1526" }}>Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Category / Domain</label>
                  <input name="category" placeholder="AI, Web Dev, Design…" value={form.category} onChange={handleChange} style={inputStyle} onFocus={focus} onBlur={blur} />
                </div>
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <label className="form-label">Application Deadline</label>
                <input name="deadline" type="date" value={form.deadline} onChange={handleChange} style={inputStyle} onFocus={focus} onBlur={blur} />
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <label className="form-label">Job Description *</label>
                <textarea
                  name="description"
                  placeholder="Describe the role, responsibilities, required skills, and what the intern will learn…"
                  rows={5}
                  required
                  value={form.description}
                  onChange={handleChange}
                  style={{ ...inputStyle, resize: "vertical", minHeight: 120 }}
                  onFocus={focus}
                  onBlur={blur}
                />
              </div>

              {error && (
                <div style={{
                  background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
                  borderRadius: 8, padding: "0.625rem 0.875rem", color: "var(--red-400)",
                  fontSize: "0.8125rem", marginBottom: "1rem",
                }}>⚠️ {error}</div>
              )}
              {success && (
                <div style={{
                  background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)",
                  borderRadius: 8, padding: "0.625rem 0.875rem", color: "var(--green-400)",
                  fontSize: "0.8125rem", marginBottom: "1rem",
                }}>✅ {success}</div>
              )}

              <div style={{ display: "flex", gap: "0.75rem" }}>
                <button type="button" onClick={() => navigate("/company/dashboard")} className="btn btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn btn-primary" style={{ flex: 1 }}>
                  {loading ? (
                    <>
                      <span className="spin" style={{
                        width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)",
                        borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                      }} />
                      Posting…
                    </>
                  ) : "Post Internship"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateInternship;
