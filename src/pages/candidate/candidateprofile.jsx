import { useEffect, useState } from "react";
import axios from "axios";
import CandidateNavbar from "../../components/candidate/navbar";
import { useTheme } from "../../context/ThemeContext";

const Profile = () => {
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();

  useEffect(() => {
    axios
      .get("/api/candidate/profile", { withCredentials: true })
      .then((res) => setCandidate(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const card = {
    background: "var(--theme-card-solid)",
    border: "1px solid var(--theme-border)",
    borderRadius: 14,
    padding: "1.5rem",
    marginBottom: "1.25rem",
    transition: "background 0.25s, border-color 0.25s",
  };

  const sectionTitle = {
    fontSize: "0.75rem",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--purple-400)",
    marginBottom: "1rem",
    display: "flex",
    alignItems: "center",
    gap: 8,
  };

  const infoRow = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: "0.5rem 0",
    borderBottom: "1px solid var(--theme-border)",
    fontSize: "0.875rem",
    gap: 16,
  };

  const label = {
    color: "var(--theme-text-muted)",
    fontWeight: 500,
    flexShrink: 0,
    width: 120,
  };

  const value = {
    color: "var(--theme-text)",
    textAlign: "right",
    wordBreak: "break-word",
  };

  if (loading) {
    return (
      <div className="dashboard-layout">
        <CandidateNavbar />
        <div className="dashboard-content">
          <div style={{ maxWidth: 720, margin: "0 auto" }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 160, marginBottom: "1.25rem", borderRadius: 14 }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const completeness = candidate?.profileCompleted
    ? 100
    : candidate
    ? Math.min(
        100,
        [
          candidate.personalInfo?.name,
          candidate.personalInfo?.email,
          candidate.personalInfo?.phone,
          candidate.personalInfo?.location,
          candidate.experienceLevel,
          candidate.skills?.technical?.length > 0,
          candidate.resume?.resumeUrl,
        ].filter(Boolean).length * 15
      )
    : 0;

  return (
    <div className="dashboard-layout">
      <CandidateNavbar candidateName={candidate?.personalInfo?.name} />

      <div className="dashboard-content" style={{ backgroundImage: "var(--theme-hero)" }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>

          {/* Page header */}
          <div style={{ marginBottom: "1.75rem" }}>
            <h2 style={{
              fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.03em",
              background: "linear-gradient(135deg, var(--theme-text), var(--purple-300))",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>My Profile</h2>
            <p style={{ color: "var(--theme-text-muted)", marginTop: 4, fontSize: "0.875rem" }}>
              Manage your personal information and preferences.
            </p>
          </div>

          {/* Profile Hero Card */}
          <div style={{
            ...card,
            background: "linear-gradient(135deg, rgba(139,92,246,0.12) 0%, rgba(6,182,212,0.08) 100%)",
            border: "1px solid rgba(139,92,246,0.2)",
            display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap",
          }}>
            {/* Avatar */}
            <div style={{
              width: 72, height: 72, borderRadius: "50%", flexShrink: 0,
              background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1.75rem", fontWeight: 800, color: "#fff",
              boxShadow: "0 0 30px rgba(139,92,246,0.35)",
            }}>
              {candidate?.personalInfo?.name?.[0]?.toUpperCase() || "?"}
            </div>

            <div style={{ flex: 1, minWidth: 180 }}>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: 4 }}>
                {candidate?.personalInfo?.name || "—"}
              </h3>
              <p style={{ fontSize: "0.875rem", color: "var(--theme-text-muted)", marginBottom: 8 }}>
                {candidate?.personalInfo?.email || "—"} · {candidate?.personalInfo?.location || "—"}
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className={`badge ${candidate?.profileCompleted ? "badge-green" : "badge-yellow"}`}>
                  {candidate?.profileCompleted ? "✓ Profile Complete" : "⚠ Incomplete Profile"}
                </span>
                {candidate?.experienceLevel && (
                  <span className="badge badge-purple">{candidate.experienceLevel}</span>
                )}
                <span className="badge badge-cyan">Score: {candidate?.aiProfile?.profileScore || 0}</span>
              </div>
            </div>

            {/* Profile Completeness */}
            <div style={{ minWidth: 160 }}>
              <div style={{
                display: "flex", justifyContent: "space-between",
                fontSize: "0.75rem", marginBottom: 6,
                color: "var(--theme-text-muted)",
              }}>
                <span>Profile strength</span>
                <span style={{ color: "var(--purple-400)", fontWeight: 700 }}>{completeness}%</span>
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 4 }}>
                <div style={{
                  height: "100%", width: `${completeness}%`,
                  background: "linear-gradient(90deg, #8b5cf6, #06b6d4)",
                  borderRadius: 4, transition: "width 0.5s ease",
                }} />
              </div>
            </div>
          </div>

          {/* Personal Info */}
          <div style={card}>
            <p style={sectionTitle}>👤 Personal Information</p>
            {[
              { label: "Full Name", val: candidate?.personalInfo?.name },
              { label: "Email", val: candidate?.personalInfo?.email },
              { label: "Phone", val: candidate?.personalInfo?.phone },
              { label: "Location", val: candidate?.personalInfo?.location },
            ].map(({ label: l, val }) => (
              <div key={l} style={infoRow}>
                <span style={label}>{l}</span>
                <span style={value}>{val || <span style={{ color: "var(--theme-placeholder)" }}>Not set</span>}</span>
              </div>
            ))}
          </div>

          {/* Skills */}
          <div style={card}>
            <p style={sectionTitle}>⚡ Skills</p>
            <div style={{ marginBottom: "1rem" }}>
              <p style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)", marginBottom: 8 }}>Technical</p>
              {candidate?.skills?.technical?.length > 0 ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {candidate.skills.technical.map((s) => (
                    <span key={s} className="badge badge-purple">{s}</span>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: "0.875rem", color: "var(--theme-placeholder)" }}>No technical skills added</span>
              )}
            </div>
            <div>
              <p style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)", marginBottom: 8 }}>Soft Skills</p>
              {candidate?.skills?.soft?.length > 0 ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {candidate.skills.soft.map((s) => (
                    <span key={s} className="badge badge-cyan">{s}</span>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: "0.875rem", color: "var(--theme-placeholder)" }}>No soft skills added</span>
              )}
            </div>
          </div>

          {/* Experience & Preferences */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem", marginBottom: "1.25rem" }}>
            <div style={{ ...card, marginBottom: 0 }}>
              <p style={sectionTitle}>📈 Experience</p>
              <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--purple-300)" }}>
                {candidate?.experienceLevel || "—"}
              </div>
            </div>
            <div style={{ ...card, marginBottom: 0 }}>
              <p style={sectionTitle}>🎯 Preferences</p>
              <div style={{ marginBottom: 8 }}>
                <p style={{ fontSize: "0.75rem", color: "var(--theme-text-muted)", marginBottom: 4 }}>Domains</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {candidate?.preferences?.domains?.length > 0
                    ? candidate.preferences.domains.map((d) => <span key={d} className="badge badge-purple">{d}</span>)
                    : <span style={{ fontSize: "0.8125rem", color: "var(--theme-placeholder)" }}>None set</span>}
                </div>
              </div>
              <div>
                <p style={{ fontSize: "0.75rem", color: "var(--theme-text-muted)", marginBottom: 4 }}>Work type</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {candidate?.preferences?.internshipType?.length > 0
                    ? candidate.preferences.internshipType.map((t) => <span key={t} className="badge badge-cyan">{t}</span>)
                    : <span style={{ fontSize: "0.8125rem", color: "var(--theme-placeholder)" }}>None set</span>}
                </div>
              </div>
            </div>
          </div>

          {/* Resume */}
          <div style={card}>
            <p style={sectionTitle}>📄 Resume</p>
            {candidate?.resume?.resumeUrl ? (
              <a
                href={candidate.resume.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm"
                style={{ textDecoration: "none" }}
              >
                📎 View Uploaded Resume
              </a>
            ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
                <span style={{ color: "var(--theme-text-muted)", fontSize: "0.875rem" }}>
                  No resume uploaded yet.
                </span>
                <a href="/candidate/resume-upload" className="btn btn-ghost btn-sm">
                  Upload Resume →
                </a>
              </div>
            )}
          </div>

          {/* Education */}
          {candidate?.education?.length > 0 && (
            <div style={card}>
              <p style={sectionTitle}>🎓 Education</p>
              {candidate.education.map((edu, i) => (
                <div key={i} style={{ ...infoRow, flexDirection: "column", alignItems: "flex-start" }}>
                  <p style={{ fontWeight: 600, fontSize: "0.9375rem" }}>
                    {edu.degree} in {edu.branch}
                  </p>
                  <p style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)" }}>
                    {edu.institute} · {edu.startYear}–{edu.endYear || "Present"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
