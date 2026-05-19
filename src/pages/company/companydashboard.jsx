import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";
import ScheduleInterviewModal from "../../components/company/ScheduleInterviewModal";
import {
  Briefcase,
  Activity,
  Users,
  Bot,
  Plus,
  Inbox,
  MapPin,
  ArrowRight,
  Copy,
  CheckCircle
} from "lucide-react";

const DashboardCompany = () => {
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduledLink, setScheduledLink] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, jobsRes] = await Promise.allSettled([
          axios.get("/api/company/profile", { withCredentials: true }),
          axios.get("/api/company/jobs", { withCredentials: true }),
        ]);
        if (profileRes.status === "fulfilled") setCompany(profileRes.value.data);
        setJobs(jobsRes.status === "fulfilled" && Array.isArray(jobsRes.value.data.data) ? jobsRes.value.data.data : []);
      } catch { setJobs([]); } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const totalApplicants = jobs.reduce((acc, job) => acc + (job.applicants?.length || 0), 0);

  const stats = [
    { icon: Briefcase, label: "Total Jobs Posted", value: jobs.length, color: "var(--purple-400)" },
    { icon: Activity, label: "Active Listings", value: jobs.filter(j => j.isActive !== false).length, color: "var(--green-400)" },
    { icon: Users, label: "Total Applicants", value: totalApplicants, color: "var(--cyan-400)" },
  ];

  return (
    <div className="dashboard-layout">
      <CompanyNavbar companyName={company?.companyName} />

      <div className="dashboard-content">
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
          <div>
            <h2 style={{
              fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em",
              background: "linear-gradient(135deg, var(--text-primary), var(--cyan-300))",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>
              {loading ? "Company Dashboard" : `Welcome, ${company?.companyName || "Company"}! 👋`}
            </h2>
            <p style={{ color: "var(--text-muted)", marginTop: 4, fontSize: "0.9375rem" }}>
              Manage your job listings and schedule AI interviews.
            </p>
          </div>
          <div style={{ display: "flex", gap: "1rem" }}>
            <button
              onClick={() => setShowScheduleModal(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.3)",
                color: "var(--purple-400)", borderRadius: 8, padding: "8px 16px",
                fontWeight: 600, cursor: "pointer", fontSize: "0.875rem"
              }}
            >
              <Bot size={16} />
              Schedule AI Interview
            </button>
            <button onClick={() => navigate("/company/create-job")} className="btn btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Plus size={16} /> Post New Job
            </button>
          </div>
        </div>

        {scheduledLink && (
          <div style={{ background: "rgba(6,182,212,0.1)", border: "1px solid rgba(6,182,212,0.3)", borderRadius: 12, padding: "1rem", marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <p style={{ fontSize: "0.875rem", color: "var(--cyan-400)", fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle size={16} /> Interview Scheduled
              </p>
              <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>Share this unique link with the candidate. It grants one-time secure access.</p>
              <code style={{ display: "block", marginTop: 8, background: "rgba(0,0,0,0.3)", padding: "6px 12px", borderRadius: 6, color: "#fff", fontSize: "0.8rem", userSelect: "all" }}>
                {scheduledLink.joinLink}
              </code>
            </div>
            <button
              onClick={() => { navigator.clipboard.writeText(scheduledLink.joinLink); alert("Link copied!"); }}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "8px 16px", borderRadius: 8, background: "var(--cyan-500)",
                border: "none", color: "#000", fontWeight: 700, cursor: "pointer"
              }}
            >
              <Copy size={16} /> Copy Link
            </button>
          </div>
        )}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", marginBottom: "1.75rem" }}>
          {loading ? (
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 100, borderRadius: 14 }} />
            ))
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

        {/* Recent Jobs Table */}
        <div style={{
          background: "var(--navy-800)", border: "1px solid var(--border-default)",
          borderRadius: 16, overflow: "hidden",
        }}>
          <div style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-default)",
          }}>
            <span className="section-title">Recent Job Listings</span>
            <button onClick={() => navigate("/company/jobs")} style={{
              background: "none", border: "none", color: "var(--cyan-400)",
              cursor: "pointer", fontSize: "0.8125rem", fontWeight: 500,
            }}>View all →</button>
          </div>

          {loading ? (
            <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: 12 }}>
              {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 56 }} />)}
            </div>
          ) : jobs.length === 0 ? (
            <div style={{ padding: "3rem", textAlign: "center" }}>
              <div style={{ display: "inline-flex", color: "var(--text-muted)", marginBottom: 12 }}>
                <Inbox size={48} />
              </div>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>No jobs posted yet</h3>
              <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.25rem" }}>
                Start attracting top candidates by posting your first internship.
              </p>
              <button onClick={() => navigate("/company/create-job")} className="btn btn-primary">
                Post First Job
              </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Type</th>
                  <th>Stipend</th>
                  <th>Duration</th>
                  <th>Posted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 8).map((job) => (
                  <tr key={job._id}>
                    <td>
                      <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{job.title}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                        <MapPin size={12} /> {job.location}
                      </div>
                    </td>
                    <td><span className="badge badge-cyan">{job.internshipType}</span></td>
                    <td><span style={{ color: "var(--purple-300)", fontWeight: 600 }}>₹{job.stipend}</span></td>
                    <td style={{ color: "var(--text-muted)" }}>{job.durationMonths}m</td>
                    <td style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                      {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td>
                      <button
                        onClick={() => navigate(`/company/jobs/${job._id}/applicants`)}
                        className="btn btn-ghost btn-sm"
                      >
                        View Applicants
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showScheduleModal && (
        <ScheduleInterviewModal
          onClose={() => setShowScheduleModal(false)}
          onSuccess={(data) => {
            setScheduledLink(data);
            setShowScheduleModal(false);
          }}
        />
      )}
    </div>
  );
};

export default DashboardCompany;
