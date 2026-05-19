import { useEffect, useState } from "react";
import axios from "axios";
import CandidateNavbar from "../../components/candidate/navbar";

const AllJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [appliedJobs, setAppliedJobs] = useState(new Set());

  useEffect(() => { fetchJobs(); fetchAppliedJobs(); }, []);
  useEffect(() => { filterJobs(); }, [jobs, searchTerm, selectedType, selectedLocation]);

  const fetchJobs = async () => {
    try {
      const res = await axios.get("/api/candidate/all-jobs", { withCredentials: true });
      setJobs(Array.isArray(res.data.data) ? res.data.data : []);
    } catch { setJobs([]); } finally { setLoading(false); }
  };

  const fetchAppliedJobs = async () => {
    try {
      const res = await axios.get("/api/candidate/jobs-applied", { withCredentials: true });
      setAppliedJobs(new Set(res.data.data.map(app => app.internshipId?._id).filter(id => id)));
    } catch { /* silent */ }
  };

  const filterJobs = () => {
    let filtered = jobs;
    if (searchTerm) {
      filtered = filtered.filter(job =>
        job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.companyId?.companyName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (selectedType) filtered = filtered.filter(job => job.internshipType === selectedType);
    if (selectedLocation) filtered = filtered.filter(job => job.location?.toLowerCase().includes(selectedLocation.toLowerCase()));
    setFilteredJobs(filtered);
  };

  const handleApply = async (jobId) => {
    setApplying(jobId);
    try {
      const res = await axios.post("/api/candidate/apply", { internshipId: jobId }, { withCredentials: true });
      alert(res.data.message);
      setAppliedJobs(prev => new Set([...prev, jobId]));
    } catch (error) {
      alert(error.response?.data?.message || "Failed to apply");
    } finally { setApplying(null); }
  };

  const uniqueTypes = [...new Set(jobs.map(j => j.internshipType).filter(Boolean))];
  const uniqueLocations = [...new Set(jobs.map(j => j.location).filter(Boolean))];

  const inputStyle = {
    background: "var(--navy-900)", border: "1px solid var(--border-default)",
    borderRadius: 8, color: "var(--text-primary)", padding: "0.5rem 0.875rem",
    fontSize: "0.875rem", fontFamily: "inherit", outline: "none", width: "100%",
    transition: "border-color 0.15s",
  };

  return (
    <div className="dashboard-layout">
      <CandidateNavbar />

      <div className="dashboard-content">

        {/* Header */}
        <div style={{ marginBottom: "1.75rem" }}>
          <h2 style={{
            fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.03em",
            background: "linear-gradient(135deg, var(--text-primary), var(--cyan-300))",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>Browse Internships</h2>
          <p style={{ color: "var(--text-muted)", marginTop: 4, fontSize: "0.875rem" }}>
            {filteredJobs.length} opportunities available
          </p>
        </div>

        {/* Filters */}
        <div style={{
          background: "var(--navy-800)", border: "1px solid var(--border-default)",
          borderRadius: 14, padding: "1.25rem", marginBottom: "1.5rem",
          display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: "0.875rem", alignItems: "end",
        }}>
          <div>
            <label className="form-label">Search</label>
            <div style={{ position: "relative" }}>
              <span style={{
                position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
                color: "var(--text-placeholder)", fontSize: "0.9rem", pointerEvents: "none",
              }}>🔍</span>
              <input
                type="text"
                placeholder="Search by title, company, skills…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ ...inputStyle, paddingLeft: "2.25rem" }}
                onFocus={(e) => e.target.style.borderColor = "var(--purple-500)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border-default)"}
              />
            </div>
          </div>
          <div>
            <label className="form-label">Type</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              style={{ ...inputStyle, appearance: "none" }}
            >
              <option value="" style={{ background: "#0d1526" }}>All Types</option>
              {uniqueTypes.map(t => <option key={t} value={t} style={{ background: "#0d1526" }}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Location</label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              style={{ ...inputStyle, appearance: "none" }}
            >
              <option value="" style={{ background: "#0d1526" }}>All Locations</option>
              {uniqueLocations.map(l => <option key={l} value={l} style={{ background: "#0d1526" }}>{l}</option>)}
            </select>
          </div>
          <button
            onClick={() => { setSearchTerm(""); setSelectedType(""); setSelectedLocation(""); }}
            className="btn btn-ghost btn-sm"
          >
            Clear
          </button>
        </div>

        {/* Job Cards */}
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {[1,2,3,4].map(i => (
              <div key={i} className="skeleton" style={{ height: 140, borderRadius: 14 }} />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div style={{
            background: "var(--navy-800)", border: "1px solid var(--border-default)",
            borderRadius: 16, padding: "3rem", textAlign: "center",
          }}>
            <div style={{ fontSize: "3rem", marginBottom: 16 }}>🔍</div>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>
              {jobs.length === 0 ? "No jobs available yet" : "No results match your filters"}
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
              {jobs.length === 0 ? "Check back soon for new opportunities." : "Try adjusting your search criteria."}
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
            {filteredJobs.map((job) => (
              <div
                key={job._id}
                style={{
                  background: "var(--navy-800)", border: "1px solid var(--border-default)",
                  borderRadius: 14, padding: "1.5rem",
                  transition: "border-color 0.2s, transform 0.2s",
                }}
                onMouseOver={e => { e.currentTarget.style.borderColor = "var(--purple-500)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                onMouseOut={e => { e.currentTarget.style.borderColor = "var(--border-default)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: 10,
                        background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(6,182,212,0.2))",
                        border: "1px solid rgba(139,92,246,0.2)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "1rem", flexShrink: 0,
                      }}>🏢</div>
                      <div>
                        <h3 style={{ fontWeight: 700, fontSize: "1.0625rem", marginBottom: 1 }}>{job.title}</h3>
                        <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                          {job.companyId?.companyName || "Company"} · {job.location}
                        </p>
                      </div>
                    </div>

                    {job.description && (
                      <p style={{
                        fontSize: "0.8125rem", color: "var(--text-muted)",
                        marginBottom: 10, lineHeight: 1.5,
                        display: "-webkit-box", WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical", overflow: "hidden",
                      }}>
                        {job.description}
                      </p>
                    )}

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      <span className="badge badge-purple">₹{job.stipend}/mo</span>
                      <span className="badge badge-cyan">{job.internshipType}</span>
                      {job.durationMonths && <span className="badge badge-gray">{job.durationMonths} months</span>}
                      {job.deadline && (
                        <span className="badge badge-yellow">
                          Deadline: {new Date(job.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ flexShrink: 0 }}>
                    {appliedJobs.has(job._id) ? (
                      <span className="badge badge-green" style={{ padding: "0.5rem 1rem", fontSize: "0.8125rem" }}>
                        ✓ Applied
                      </span>
                    ) : (
                      <button
                        onClick={() => handleApply(job._id)}
                        disabled={applying === job._id}
                        className="btn btn-primary btn-sm"
                      >
                        {applying === job._id ? (
                          <>
                            <span className="spin" style={{
                              width: 12, height: 12, border: "2px solid rgba(255,255,255,0.3)",
                              borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                            }} />
                            Applying...
                          </>
                        ) : "Apply Now"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AllJobs;
