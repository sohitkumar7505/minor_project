import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";

const statusBadge = (status) => {
  const map = {
    applied: "badge-purple", shortlisted: "badge-yellow",
    interview: "badge-cyan", selected: "badge-green", rejected: "badge-red",
  };
  return map[status] || "badge-gray";
};

const ScoreBar = ({ score }) => {
  const color =
    score >= 75 ? "#4ade80" :
    score >= 50 ? "#facc15" :
    score >= 25 ? "#fb923c" : "#f87171";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 140 }}>
      <div style={{
        flex: 1, height: 6, background: "rgba(255,255,255,0.08)",
        borderRadius: 4, overflow: "hidden",
      }}>
        <div style={{
          height: "100%", width: `${Math.max(0, Math.min(100, score))}%`,
          background: color, borderRadius: 4,
          transition: "width 0.6s ease",
        }} />
      </div>
      <span style={{ fontSize: "0.8125rem", fontWeight: 700, color, flexShrink: 0 }}>
        {score}/100
      </span>
    </div>
  );
};

const JobApplicants = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [rescoring, setRescoring] = useState(null);
  const [sortBy, setSortBy] = useState("score");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => { fetchApplicants(); }, [jobId, sortBy]);

  const fetchApplicants = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `/api/company/jobs/${jobId}/applicants?sort=${sortBy}`,
        { withCredentials: true }
      );
      setJob(res.data.job);
      setApplicants(res.data.data);
    } catch (error) {
      if (error.response?.status === 404) {
        alert("Job not found");
        navigate("/company/dashboard");
      }
    } finally { setLoading(false); }
  };

  const updateStatus = async (applicationId, newStatus) => {
    setUpdating(applicationId);
    try {
      const res = await axios.put(
        `/api/company/jobs/${jobId}/applicants/${applicationId}/status`,
        { status: newStatus }, { withCredentials: true }
      );
      setApplicants(prev => prev.map(app =>
        app._id === applicationId ? res.data.data : app
      ));
    } catch { alert("Failed to update status"); }
    finally { setUpdating(null); }
  };

  const handleRescore = async (applicationId) => {
    setRescoring(applicationId);
    try {
      const res = await axios.post(
        `/api/company/jobs/${jobId}/applicants/${applicationId}/rescore`,
        {}, { withCredentials: true }
      );
      const { aiScore, aiRemarks } = res.data.data;
      setApplicants(prev => prev.map(app =>
        app._id === applicationId ? { ...app, aiScore, aiRemarks } : app
      ));
    } catch { alert("Rescore failed"); }
    finally { setRescoring(null); }
  };

  const filtered = statusFilter === "all"
    ? applicants
    : applicants.filter(a => (a.status || "applied") === statusFilter);

  const topScore = applicants.length > 0
    ? Math.max(...applicants.map(a => a.aiScore || 0))
    : 0;

  return (
    <div className="dashboard-layout">
      <CompanyNavbar />
      <div className="dashboard-content" style={{ backgroundImage: "var(--theme-hero)" }}>

        {/* Back */}
        <button onClick={() => navigate("/company/dashboard")} style={{
          background: "none", border: "none", color: "var(--theme-text-muted)",
          cursor: "pointer", fontSize: "0.875rem", marginBottom: "1.25rem",
          display: "flex", alignItems: "center", gap: 6,
        }}>
          ← Back to Dashboard
        </button>

        {/* Job Header */}
        {job && (
          <div style={{
            background: "linear-gradient(135deg, rgba(139,92,246,0.12), rgba(6,182,212,0.08))",
            border: "1px solid rgba(139,92,246,0.2)", borderRadius: 16,
            padding: "1.5rem", marginBottom: "1.5rem",
          }}>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 800, marginBottom: 8, letterSpacing: "-0.02em" }}>
              {job.title}
            </h2>
            <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ color: "var(--theme-text-muted)", fontSize: "0.875rem" }}>📍 {job.location}</span>
              <span style={{ color: "var(--theme-text-muted)", fontSize: "0.875rem" }}>💰 ₹{job.stipend}/mo</span>
              <span className="badge badge-cyan">{job.internshipType}</span>
              <span className="badge badge-purple">{applicants.length} applicant{applicants.length !== 1 ? "s" : ""}</span>
              {topScore > 0 && (
                <span className="badge badge-green">Top AI Score: {topScore}/100</span>
              )}
            </div>
          </div>
        )}

        {/* Controls */}
        <div style={{
          background: "var(--theme-card-solid)", border: "1px solid var(--theme-border)",
          borderRadius: 12, padding: "1rem 1.25rem", marginBottom: "1.25rem",
          display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap",
          transition: "background 0.25s",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)", fontWeight: 500 }}>Sort by:</span>
            {["score", "date"].map(s => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`btn btn-sm ${sortBy === s ? "btn-primary" : "btn-ghost"}`}
              >
                {s === "score" ? "🏆 AI Score" : "📅 Date"}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
            <span style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)", fontWeight: 500 }}>Filter:</span>
            {["all", "applied", "shortlisted", "interview", "selected", "rejected"].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`btn btn-sm ${statusFilter === s ? "btn-primary" : "btn-ghost"}`}
                style={{ textTransform: "capitalize" }}
              >
                {s === "all" ? "All" : s}
              </button>
            ))}
          </div>
        </div>

        {/* Applicant Cards */}
        <div style={{
          background: "var(--theme-card-solid)", border: "1px solid var(--theme-border)",
          borderRadius: 16, overflow: "hidden", transition: "background 0.25s",
        }}>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--theme-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="section-title">
              Applicants ({loading ? "…" : filtered.length})
            </span>
            {sortBy === "score" && !loading && applicants.length > 0 && (
              <span style={{ fontSize: "0.75rem", color: "var(--theme-text-muted)" }}>
                📊 Ranked by AI match score
              </span>
            )}
          </div>

          {loading ? (
            <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: 12 }}>
              {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 130 }} />)}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: "3rem", textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>📭</div>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>No applications yet</h3>
              <p style={{ color: "var(--theme-text-muted)", fontSize: "0.875rem" }}>
                Applications will appear here once candidates apply.
              </p>
            </div>
          ) : (
            <div>
              {filtered.map((application, idx) => {
                const cand = application.candidateId;
                const score = application.aiScore || 0;
                const isTop = sortBy === "score" && idx === 0 && score > 0;

                return (
                  <div key={application._id} style={{
                    padding: "1.5rem",
                    borderBottom: idx < filtered.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                    background: isTop ? "rgba(74,222,128,0.04)" : "transparent",
                    transition: "background 0.2s",
                  }}>
                    <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>

                      {/* Rank number */}
                      {sortBy === "score" && (
                        <div style={{
                          width: 36, height: 36, borderRadius: 10,
                          background: isTop
                            ? "linear-gradient(135deg, #4ade80, #06b6d4)"
                            : "rgba(255,255,255,0.06)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: isTop ? "1rem" : "0.8125rem",
                          fontWeight: 800, color: isTop ? "#fff" : "var(--theme-text-muted)",
                          flexShrink: 0,
                        }}>
                          {isTop ? "🥇" : `#${idx + 1}`}
                        </div>
                      )}

                      {/* Avatar */}
                      <div style={{
                        width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                        background: "linear-gradient(135deg, rgba(139,92,246,0.25), rgba(6,182,212,0.2))",
                        border: "1px solid rgba(139,92,246,0.3)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "1.125rem", fontWeight: 700, color: "var(--purple-300)",
                      }}>
                        {cand?.personalInfo?.name?.[0]?.toUpperCase() || "?"}
                      </div>

                      {/* Main Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
                          <div>
                            <h4 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: 2 }}>
                              {cand?.personalInfo?.name || "Unknown Candidate"}
                            </h4>
                            <p style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)" }}>
                              ✉ {cand?.personalInfo?.email || "—"} · 📍 {cand?.personalInfo?.location || "—"}
                            </p>
                          </div>
                          <span className={`badge ${statusBadge(application.status || "applied")}`}>
                            {application.status || "applied"}
                          </span>
                        </div>

                        {/* AI Score Row */}
                        <div style={{
                          display: "flex", alignItems: "center", gap: "1.5rem",
                          marginTop: 10, flexWrap: "wrap",
                        }}>
                          <div>
                            <p style={{ fontSize: "0.7rem", color: "var(--theme-text-muted)", marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              AI Match Score
                            </p>
                            <ScoreBar score={score} />
                          </div>
                          <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)" }}>
                              🎓 {cand?.experienceLevel || "N/A"}
                            </span>
                            <span style={{ fontSize: "0.8125rem", color: "var(--theme-text-muted)" }}>
                              📅 {application.appliedAt ? new Date(application.appliedAt).toLocaleDateString() : "—"}
                            </span>
                          </div>
                        </div>

                        {/* AI Remarks */}
                        {application.aiRemarks && (
                          <div style={{
                            marginTop: 10,
                            background: "rgba(139,92,246,0.06)",
                            border: "1px solid rgba(139,92,246,0.15)",
                            borderRadius: 8, padding: "0.5rem 0.875rem",
                            fontSize: "0.8125rem", color: "var(--theme-text-muted)", lineHeight: 1.5,
                          }}>
                            🤖 {application.aiRemarks}
                          </div>
                        )}

                        {/* Skills */}
                        {cand?.skills?.technical?.length > 0 && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }}>
                            {cand.skills.technical.slice(0, 7).map((skill, i) => (
                              <span key={i} className="badge badge-purple">{skill}</span>
                            ))}
                            {cand.skills.technical.length > 7 && (
                              <span className="badge badge-gray">+{cand.skills.technical.length - 7}</span>
                            )}
                          </div>
                        )}

                        {/* Action row */}
                        <div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
                          {/* Status buttons */}
                          {["shortlisted", "interview", "selected", "rejected"].map(status => (
                            application.status !== status && (
                              <button
                                key={status}
                                onClick={() => updateStatus(application._id, status)}
                                disabled={updating === application._id}
                                className={`btn btn-sm ${
                                  status === "selected" ? "btn-primary" :
                                  status === "rejected" ? "btn-danger" : "btn-ghost"
                                }`}
                                style={{ textTransform: "capitalize" }}
                              >
                                {updating === application._id ? "…" : status}
                              </button>
                            )
                          ))}

                          {/* Rescore button */}
                          <button
                            onClick={() => handleRescore(application._id)}
                            disabled={rescoring === application._id}
                            className="btn btn-ghost btn-sm"
                            style={{
                              marginLeft: "auto",
                              fontSize: "0.75rem",
                              color: "var(--theme-text-muted)",
                            }}
                          >
                            {rescoring === application._id ? (
                              <>
                                <span className="spin" style={{
                                  width: 10, height: 10, border: "1.5px solid rgba(255,255,255,0.2)",
                                  borderTopColor: "currentColor", borderRadius: "50%", display: "inline-block",
                                }} />
                                Scoring…
                              </>
                            ) : "🔄 Rescore"}
                          </button>

                          {/* View AI Profile */}
                          <button
                            onClick={() => navigate(`/interviewer/candidate/${cand._id}/intelligence`)}
                            className="btn btn-primary btn-sm"
                            style={{
                              marginLeft: 6,
                              fontSize: "0.75rem",
                              background: "linear-gradient(135deg, #06b6d4, #8b5cf6)",
                              border: "none",
                            }}
                          >
                            🧠 View AI Profile
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobApplicants;
