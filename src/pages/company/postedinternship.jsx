import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";

const PostedInternships = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await axios.get("/api/company/jobs", { withCredentials: true });
        setJobs(Array.isArray(res.data.data) ? res.data.data : []);
      } catch { setJobs([]); } finally { setLoading(false); }
    };
    fetchJobs();
  }, []);

  return (
    <div className="dashboard-layout">
      <CompanyNavbar />
      <div className="dashboard-content">

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem" }}>
          <div>
            <h2 style={{
              fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.03em",
              background: "linear-gradient(135deg, var(--text-primary), var(--cyan-300))",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>My Job Listings</h2>
            <p style={{ color: "var(--text-muted)", marginTop: 4, fontSize: "0.875rem" }}>
              {jobs.length} internship{jobs.length !== 1 ? "s" : ""} posted
            </p>
          </div>
          <button onClick={() => navigate("/company/create-job")} className="btn btn-primary">
            + Post New Job
          </button>
        </div>

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
            {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 180, borderRadius: 14 }} />)}
          </div>
        ) : jobs.length === 0 ? (
          <div style={{
            background: "var(--navy-800)", border: "1px solid var(--border-default)",
            borderRadius: 16, padding: "4rem", textAlign: "center",
          }}>
            <div style={{ fontSize: "3rem", marginBottom: 16 }}>📭</div>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>No listings yet</h3>
            <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem", fontSize: "0.875rem" }}>
              Post your first internship to start receiving applications.
            </p>
            <button onClick={() => navigate("/company/create-job")} className="btn btn-primary">
              Post First Internship
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
            {jobs.map((job) => (
              <div
                key={job._id}
                style={{
                  background: "var(--navy-800)", border: "1px solid var(--border-default)",
                  borderRadius: 14, padding: "1.5rem",
                  transition: "border-color 0.2s, transform 0.2s",
                  display: "flex", flexDirection: "column",
                }}
                onMouseOver={e => { e.currentTarget.style.borderColor = "var(--cyan-400)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseOut={e => { e.currentTarget.style.borderColor = "var(--border-default)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontWeight: 700, fontSize: "1.0625rem", marginBottom: 6 }}>{job.title}</h3>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                    <span className="badge badge-cyan">{job.internshipType}</span>
                    <span className="badge badge-purple">₹{job.stipend}/mo</span>
                    {job.durationMonths && <span className="badge badge-gray">{job.durationMonths}m</span>}
                  </div>
                  <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginBottom: 6 }}>
                    📍 {job.location}
                  </p>
                  {job.description && (
                    <p style={{
                      fontSize: "0.8125rem", color: "var(--text-muted)", lineHeight: 1.5,
                      display: "-webkit-box", WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical", overflow: "hidden", marginBottom: 8,
                    }}>
                      {job.description}
                    </p>
                  )}
                  <p style={{ fontSize: "0.75rem", color: "var(--text-placeholder)" }}>
                    Posted {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : "—"}
                  </p>
                </div>
                <button
                  onClick={() => navigate(`/company/jobs/${job._id}/applicants`)}
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: "1rem" }}
                >
                  View Applicants →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PostedInternships;
