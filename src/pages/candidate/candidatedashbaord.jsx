import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import CandidateNavbar from "../../components/candidate/navbar";
import {
  ClipboardList,
  Briefcase,
  Star,
  CheckCircle2,
  AlertCircle,
  Search,
  Inbox,
  ArrowRight,
  Mic
} from "lucide-react";

const SkeletonCard = () => (
  <div className="stat-card skeleton" style={{ height: 100 }} />
);

const DashboardCandidate = () => {
  const [candidate, setCandidate] = useState(null);
  const [matchedJobs, setMatchedJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [profileRes, matchedRes, appliedRes] = await Promise.allSettled([
          axios.get("/api/candidate/profile", { withCredentials: true }),
          axios.get("/api/candidate/jobs-matched", { withCredentials: true }),
          axios.get("/api/candidate/jobs-applied", { withCredentials: true }),
        ]);
        if (profileRes.status === "fulfilled") setCandidate(profileRes.value.data);
        else setError("Failed to load profile");
        setMatchedJobs(matchedRes.status === "fulfilled" && Array.isArray(matchedRes.value.data.data) ? matchedRes.value.data.data : []);
        setAppliedJobs(appliedRes.status === "fulfilled" && Array.isArray(appliedRes.value.data.data) ? appliedRes.value.data.data : []);
      } catch {
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const statusColor = (status) => {
    const map = { applied: "badge-purple", shortlisted: "badge-yellow", selected: "badge-green", rejected: "badge-red" };
    return map[status] || "badge-gray";
  };

  const stats = [
    { icon: ClipboardList, label: "Applied Jobs", value: loading ? "—" : appliedJobs.length, color: "var(--purple-400)" },
    { icon: Briefcase, label: "Matched Jobs", value: loading ? "—" : matchedJobs.length, color: "var(--cyan-400)" },
    { icon: Star, label: "Profile Score", value: loading ? "—" : (candidate?.aiProfile?.profileScore || 0), color: "var(--yellow-400)" },
    { icon: CheckCircle2, label: "Profile Status", value: loading ? "—" : (candidate?.profileCompleted ? "Complete" : "Incomplete"), color: "var(--green-400)" },
  ];

  const profileCompleteness = candidate?.profileCompleted ? 100 : candidate ? 45 : 0;

  return (
    <div className="dashboard-layout">
      <CandidateNavbar candidateName={candidate?.personalInfo?.name} />

      <div className="dashboard-content">

        {/* Header */}
        <div style={{ marginBottom: "2rem" }}>
          <h2 style={{
            fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em",
            background: "linear-gradient(135deg, var(--text-primary), var(--purple-300))",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>
            {loading ? "Welcome back!" : `Welcome, ${candidate?.personalInfo?.name?.split(" ")[0] || "Candidate"}! 👋`}
          </h2>
          <p style={{ color: "var(--text-muted)", marginTop: 4, fontSize: "0.9375rem" }}>
            Here's what's happening with your job search today.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 10, padding: "1rem", marginBottom: "1.5rem",
            color: "var(--red-400)", display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <AlertCircle size={18} />
              {error}
            </span>
            <button onClick={() => window.location.reload()} className="btn btn-sm btn-ghost">Retry</button>
          </div>
        )}

        {/* Profile Completion Banner */}
        {!loading && !candidate?.profileCompleted && (
          <div style={{
            background: "linear-gradient(135deg, rgba(139,92,246,0.15), rgba(6,182,212,0.1))",
            border: "1px solid rgba(139,92,246,0.25)",
            borderRadius: 14, padding: "1.25rem 1.5rem",
            marginBottom: "1.5rem",
            display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem",
          }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <p style={{ fontWeight: 700, marginBottom: 6 }}>Complete your profile to get better matches</p>
              <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: 4, height: 6, width: "100%", maxWidth: 280 }}>
                <div style={{
                  height: "100%", width: `${profileCompleteness}%`,
                  background: "linear-gradient(90deg, #8b5cf6, #06b6d4)",
                  borderRadius: 4, transition: "width 0.5s ease",
                }} />
              </div>
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 4 }}>
                {profileCompleteness}% complete
              </p>
            </div>
            <button onClick={() => navigate("/candidate/profile")} className="btn btn-primary btn-sm">
              Complete Profile <ArrowRight size={14} />
            </button>
          </div>
        )}

        {/* Stats Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
          {loading ? (
            Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)
          ) : (
            stats.map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="stat-card fade-in">
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: `${color}1a`, border: `1px solid ${color}40`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color, marginBottom: "0.75rem",
                }}>
                  <Icon size={20} />
                </div>
                <div style={{ fontSize: "1.625rem", fontWeight: 800, color }}>{value}</div>
                <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginTop: 2 }}>{label}</div>
              </div>
            ))
          )}
        </div>

        {/* AI Feature Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
          {/* AI Interview Co-Pilot */}
          <div style={{
            background: "linear-gradient(135deg, rgba(13, 21, 38, 0.9) 0%, rgba(3, 7, 18, 0.95) 100%)",
            border: "1px solid rgba(139,92,246,0.25)", borderRadius: 16,
            padding: "1.5rem",
            position: "relative", overflow: "hidden",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
          }}>
            <div style={{ flex: 1, zIndex: 2 }}>
              <h3 style={{ fontWeight: 800, marginBottom: 6, fontSize: "1.125rem", background: "linear-gradient(135deg, #a78bfa, #22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                AI Interview Co-Pilot
              </h3>
              <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginBottom: "1rem", lineHeight: 1.5 }}>
                Get interviewed on your GitHub projects with adaptive, secure AI questions.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: "1.25rem" }}>
                {["GitHub Analysis", "Adaptive Code", "Score Report"].map(tag => (
                  <span key={tag} className="badge badge-purple">{tag}</span>
                ))}
              </div>
              <button onClick={() => navigate("/ai-interview")} className="btn btn-primary btn-sm">
                Launch Co-Pilot <ArrowRight size={14} />
              </button>
            </div>
            <div style={{ width: 100, height: 100, position: "relative", flexShrink: 0 }}>
              <img
                src="/ai_interviewer_avatar.png"
                alt="AI Interviewer"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  borderRadius: 16,
                }}
                className="pulse-glow"
              />
            </div>
          </div>

          {/* Mock Interview */}
          <div style={{
            background: "linear-gradient(135deg, rgba(6,182,212,0.12) 0%, rgba(74,222,128,0.08) 100%)",
            border: "1px solid rgba(6,182,212,0.2)", borderRadius: 16,
            padding: "1.5rem",
            position: "relative", overflow: "hidden",
          }}>
            <div style={{
              position: "absolute", top: -20, right: -20, width: 120, height: 120,
              background: "radial-gradient(circle, rgba(6,182,212,0.15), transparent 70%)",
              borderRadius: "50%",
            }} />
            <div style={{ position: "relative" }}>
              <div style={{ display: "inline-flex", padding: 8, background: "rgba(6,182,212,0.12)", borderRadius: 8, color: "var(--cyan-400)", marginBottom: 12 }}>
                <Mic size={24} />
              </div>
              <h3 style={{ fontWeight: 700, marginBottom: 6 }}>Mock Interview Practice</h3>
              <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
                Practice real interview questions with instant AI feedback.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: "1rem" }}>
                {["Voice Input", "Instant Score", "Custom Topics"].map(tag => (
                  <span key={tag} className="badge badge-cyan">{tag}</span>
                ))}
              </div>
              <button onClick={() => navigate("/interview")} className="btn btn-ghost btn-sm">
                Start Practice <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
          <button onClick={() => navigate("/candidate/all-jobs")} className="btn btn-primary">
            Browse All Jobs
          </button>
          <button onClick={() => navigate("/candidate/coaching")} className="btn btn-primary" style={{ background: "linear-gradient(135deg, #06b6d4, #8b5cf6)", border: "none" }}>
            View Growth & Coaching
          </button>
          <button onClick={() => navigate("/candidate/profile")} className="btn btn-ghost">
            Update Profile
          </button>
        </div>

        {/* Bottom Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.25rem" }}>

          {/* Recommended Jobs */}
          <div style={{
            background: "var(--navy-800)",
            border: "1px solid var(--border-default)",
            borderRadius: 16, padding: "1.5rem",
          }}>
            <div className="section-header">
              <span className="section-title">Recommended Jobs</span>
              {matchedJobs.length > 0 && (
                <button onClick={() => navigate("/candidate/all-jobs")} style={{
                  background: "none", border: "none", color: "var(--purple-400)",
                  cursor: "pointer", fontSize: "0.8125rem", fontWeight: 500,
                }}>View all →</button>
              )}
            </div>
            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 60 }} />)}
              </div>
            ) : matchedJobs.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {matchedJobs.slice(0, 4).map((job) => (
                  <div
                    key={job._id}
                    onClick={() => navigate("/candidate/all-jobs")}
                    style={{
                      background: "var(--navy-900)", border: "1px solid var(--border-default)",
                      borderRadius: 10, padding: "0.875rem",
                      cursor: "pointer", transition: "border-color 0.2s",
                    }}
                    onMouseOver={e => e.currentTarget.style.borderColor = "var(--purple-500)"}
                    onMouseOut={e => e.currentTarget.style.borderColor = "var(--border-default)"}
                  >
                    <p style={{ fontWeight: 600, fontSize: "0.9375rem", marginBottom: 4 }}>{job.title}</p>
                    <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                      {job.companyId?.companyName || "Company"} · {job.location}
                    </p>
                    <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                      <span className="badge badge-purple">₹{job.stipend}</span>
                      <span className="badge badge-gray">{job.internshipType}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "2rem 0" }}>
                <div style={{ display: "inline-flex", color: "var(--text-muted)", marginBottom: 12 }}>
                  <Search size={32} />
                </div>
                <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  No matches yet. Complete your profile for better recommendations.
                </p>
                <button onClick={() => navigate("/candidate/profile")} className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}>
                  Complete Profile
                </button>
              </div>
            )}
          </div>

          {/* Applied Jobs */}
          <div style={{
            background: "var(--navy-800)",
            border: "1px solid var(--border-default)",
            borderRadius: 16, padding: "1.5rem",
          }}>
            <div className="section-header">
              <span className="section-title">My Applications</span>
              <span className="badge badge-purple">{appliedJobs.length}</span>
            </div>
            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 55 }} />)}
              </div>
            ) : appliedJobs.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {appliedJobs.slice(0, 5).map((app) => (
                  <div key={app._id} style={{
                    background: "var(--navy-900)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10, padding: "0.875rem",
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                  }}>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: "0.9rem" }}>{app.internshipId?.title || "Job"}</p>
                      <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : ""}
                      </p>
                    </div>
                    <span className={`badge ${statusColor(app.status)}`}>
                      {app.status || "applied"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "2rem 0" }}>
                <div style={{ display: "inline-flex", color: "var(--text-muted)", marginBottom: 12 }}>
                  <Inbox size={32} />
                </div>
                <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  No applications yet. Start browsing jobs!
                </p>
                <button onClick={() => navigate("/candidate/all-jobs")} className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                  Browse Jobs
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardCandidate;
