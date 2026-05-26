import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { 
  BrainCircuit, GitCommit, Code, LayoutDashboard, Target,
  Zap, AlertTriangle, Lightbulb, RefreshCw, ChevronLeft
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function CandidateIntelligence() {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  
  const [candidate, setCandidate] = useState(null);
  const [intelligence, setIntelligence] = useState(null);
  const [growth, setGrowth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState(null);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [intelRes, growthRes, candRes] = await Promise.allSettled([
        axios.get(`/api/memory/intelligence/${candidateId}`, { withCredentials: true }),
        axios.get(`/api/memory/growth/${candidateId}`, { withCredentials: true }),
        axios.get(`/api/company/candidate/${candidateId}`, { withCredentials: true }).catch(() => null)
      ]);

      if (intelRes.status === "fulfilled") setIntelligence(intelRes.value.data.data?.intelligenceProfile);
      if (growthRes.status === "fulfilled") setGrowth(growthRes.value.data.data);
      if (candRes.status === "fulfilled" && candRes.value?.data) setCandidate(candRes.value.data);
      
    } catch (err) {
      setError("Failed to load candidate intelligence.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [candidateId]);

  const buildProfile = async () => {
    try {
      setBuilding(true);
      const res = await axios.post('/api/memory/intelligence/build', { candidateId }, { withCredentials: true });
      setIntelligence(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to trigger AI rebuild.");
    } finally {
      setBuilding(false);
    }
  };

  const S = {
    card: {
      background: "var(--navy-800)",
      border: "1px solid var(--border-default)",
      borderRadius: 16,
      padding: "1.5rem",
    },
    title: {
      fontSize: "1.1rem", fontWeight: 700,
      display: "flex", alignItems: "center", gap: 8,
      marginBottom: "1.25rem",
    }
  };

  const chartData = growth?.growthTimeline?.map((g, i) => ({
    name: `Int ${i+1}`,
    Technical: g.technicalScore,
    Communication: g.communicationScore,
    Confidence: g.confidenceScore,
  })) || [];

  return (
    <div className="dashboard-layout" style={{ minHeight: "100vh", background: "var(--navy-900)" }}>
      {/* Top Bar */}
      <div style={{
        padding: "1.5rem 2rem", borderBottom: "1px solid var(--border-default)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, background: "rgba(13, 21, 38, 0.8)", backdropFilter: "blur(12px)", zIndex: 10
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
          <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm" style={{ padding: "0.5rem" }}>
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
              AI Intelligence Profile
            </h1>
            <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", marginTop: 2 }}>
              {candidate?.personalInfo?.name ? `Candidate: ${candidate.personalInfo.name}` : `ID: ${candidateId}`}
            </p>
          </div>
        </div>
        <button 
          onClick={buildProfile} 
          disabled={building} 
          className="btn btn-primary"
          style={{ background: "linear-gradient(135deg, #8b5cf6, #d946ef)", border: "none" }}
        >
          {building ? <><RefreshCw className="spin" size={16}/> Compiling AI Profile...</> : <><BrainCircuit size={16}/> Refresh Profile</>}
        </button>
      </div>

      <div style={{ padding: "2rem", maxWidth: 1400, margin: "0 auto", display: "grid", gap: "1.5rem" }}>
        
        {loading ? (
          <div style={{ display: "grid", gap: "1.5rem" }}>
            <div className="skeleton" style={{ height: 200, borderRadius: 16 }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
              <div className="skeleton" style={{ height: 300, borderRadius: 16 }} />
              <div className="skeleton" style={{ height: 300, borderRadius: 16 }} />
            </div>
          </div>
        ) : (
          <>
            {/* Actual Candidate Profile Section */}
            {candidate && (
              <div style={{ ...S.card, display: "flex", flexWrap: "wrap", gap: "2rem", alignItems: "flex-start" }}>
                <div style={{ flex: 1, minWidth: 250 }}>
                  <h2 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "0.5rem" }}>
                    {candidate.personalInfo?.name || "Candidate Profile"}
                  </h2>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1rem" }}>
                    {candidate.personalInfo?.email} • {candidate.personalInfo?.location}
                  </p>
                  
                  <div style={{ marginBottom: "1rem" }}>
                    <strong style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6 }}>Experience Level</strong>
                    <span className="badge badge-purple">{candidate.experienceLevel || "Fresher"}</span>
                  </div>

                  {candidate.education?.length > 0 && (
                    <div>
                      <strong style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6 }}>Education</strong>
                      <div style={{ fontSize: "0.875rem", display: "grid", gap: 4 }}>
                        {candidate.education.map((edu, i) => (
                          <div key={i}>
                            <strong>{edu.degree} in {edu.branch}</strong> <br/>
                            <span style={{ color: "var(--text-muted)" }}>{edu.institute} ({edu.startYear} - {edu.endYear})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ flex: 2, minWidth: 300 }}>
                  <div style={{ marginBottom: "1.5rem" }}>
                    <strong style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6 }}>Technical Skills</strong>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {candidate.skills?.technical?.map(skill => (
                        <span key={skill} className="badge badge-cyan">{skill}</span>
                      )) || <span style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>No technical skills listed</span>}
                    </div>
                  </div>

                  <div style={{ marginBottom: "1.5rem" }}>
                    <strong style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6 }}>Soft Skills</strong>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {candidate.skills?.soft?.map(skill => (
                        <span key={skill} className="badge badge-gray">{skill}</span>
                      )) || <span style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>No soft skills listed</span>}
                    </div>
                  </div>

                  {candidate.resume?.resumeText && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <strong style={{ fontSize: "0.8125rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Resume Preview</strong>
                        {candidate.resume?.resumeUrl && (
                          <a
                            href={`/api/candidate/resume/raw/${candidateId}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              fontSize: "0.75rem",
                              color: "#a78bfa",
                              textDecoration: "underline",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            📄 Open Original Resume File
                          </a>
                        )}
                      </div>
                      <div style={{
                        background: "rgba(0,0,0,0.2)", padding: "1rem", borderRadius: 8,
                        fontSize: "0.8125rem", color: "var(--text-muted)",
                        maxHeight: 150, overflowY: "auto", whiteSpace: "pre-wrap"
                      }}>
                        {candidate.resume.resumeText}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ width: "100%", height: 1, background: "var(--border-default)", margin: "1rem 0" }} />

            {error && !intelligence ? (
              <div style={{ ...S.card, textAlign: "center", padding: "4rem" }}>
                <AlertTriangle size={48} style={{ color: "var(--red-400)", marginBottom: "1rem" }} />
                <h3>No Intelligence Data</h3>
                <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>{error}</p>
                <button onClick={buildProfile} disabled={building} className="btn btn-primary">
                  Generate AI Profile
                </button>
              </div>
            ) : !intelligence?.github?.summary && !intelligence?.leetcode?.summary && !intelligence?.unified_strengths?.length && chartData.length === 0 ? (
          <div style={{ ...S.card, textAlign: "center", padding: "6rem 2rem", background: "linear-gradient(135deg, rgba(13, 21, 38, 0.9), rgba(139, 92, 246, 0.05))" }}>
            <BrainCircuit size={64} style={{ color: "var(--purple-400)", marginBottom: "1.5rem", opacity: 0.5 }} />
            <h2 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>No AI Profile Generated Yet</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: "2rem", maxWidth: 400, margin: "0 auto 2rem" }}>
              This candidate hasn't completed any AI interviews yet, or their intelligence profile hasn't been compiled.
            </p>
            <button onClick={buildProfile} disabled={building} className="btn btn-primary" style={{ background: "linear-gradient(135deg, #8b5cf6, #d946ef)", border: "none", padding: "0.75rem 1.5rem" }}>
              {building ? "Compiling Profile..." : "Force Generate Profile"}
            </button>
          </div>
        ) : (
          <>
            {/* Scraped Overviews */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
              {intelligence?.github?.summary && (
                <div style={{ ...S.card, borderTop: "3px solid var(--purple-500)" }}>
                  <h3 style={S.title}><GitCommit style={{ color: "var(--purple-400)" }} size={20}/> GitHub Identity</h3>
                  <p style={{ fontSize: "0.9375rem", color: "var(--text-primary)", lineHeight: 1.6 }}>
                    {intelligence.github.summary}
                  </p>
                </div>
              )}
              {intelligence?.leetcode?.summary && (
                <div style={{ ...S.card, borderTop: "3px solid var(--yellow-500)" }}>
                  <h3 style={S.title}><Code style={{ color: "var(--yellow-400)" }} size={20}/> Coding Profile</h3>
                  <p style={{ fontSize: "0.9375rem", color: "var(--text-primary)", lineHeight: 1.6 }}>
                    {intelligence.leetcode.summary}
                  </p>
                </div>
              )}
              <div style={{ ...S.card, borderTop: "3px solid var(--cyan-500)" }}>
                <h3 style={S.title}><LayoutDashboard style={{ color: "var(--cyan-400)" }} size={20}/> Core Strengths</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {intelligence?.unified_strengths?.map(s => (
                    <span key={s} className="badge badge-cyan" style={{ fontSize: "0.8125rem", padding: "0.4rem 0.75rem" }}>
                      {s}
                    </span>
                  )) || <span style={{ color: "var(--text-muted)" }}>No strengths identified yet.</span>}
                </div>
              </div>
            </div>

            {/* Main Insights Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "1.5rem" }}>
              
              {/* Left Col: Chart & Behaviors */}
              <div style={{ display: "grid", gap: "1.5rem" }}>
                <div style={S.card}>
                  <h3 style={S.title}><Target style={{ color: "var(--green-400)" }} size={20}/> Interview Performance Growth</h3>
                  {chartData.length > 0 ? (
                    <div style={{ height: 300, width: "100%" }}>
                      <ResponsiveContainer>
                        <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                          <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
                          <YAxis stroke="var(--text-muted)" fontSize={12} domain={[0, 10]} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: "var(--navy-900)", border: "1px solid var(--border-default)", borderRadius: 8 }}
                          />
                          <Line type="monotone" dataKey="Technical" stroke="#06b6d4" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                          <Line type="monotone" dataKey="Communication" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
                          <Line type="monotone" dataKey="Confidence" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                      Not enough interview data for chart.
                    </div>
                  )}
                </div>

                {intelligence?.behavioral_patterns && (
                  <div style={S.card}>
                    <h3 style={S.title}><Zap style={{ color: "var(--yellow-400)" }} size={20}/> Behavioral Analysis</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div style={{ background: "rgba(0,0,0,0.2)", padding: "1rem", borderRadius: 8 }}>
                        <span style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)" }}>Primary Style</span>
                        <div style={{ fontWeight: 600, fontSize: "1.1rem", marginTop: 4 }}>
                          {intelligence.behavioral_patterns.communication_style || "Unknown"}
                        </div>
                      </div>
                      <div style={{ background: "rgba(0,0,0,0.2)", padding: "1rem", borderRadius: 8 }}>
                        <span style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)" }}>Confidence Trend</span>
                        <div style={{ fontWeight: 600, fontSize: "1.1rem", marginTop: 4 }}>
                          {intelligence.behavioral_patterns.confidence_trend || "Unknown"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Col: Weaknesses & Recommendations */}
              <div style={{ display: "grid", gap: "1.5rem" }}>
                
                <div style={S.card}>
                  <h3 style={S.title}><AlertTriangle style={{ color: "var(--red-400)" }} size={20}/> Identified Weaknesses</h3>
                  {intelligence?.unified_weaknesses?.length > 0 ? (
                    <ul style={{ paddingLeft: "1.25rem", margin: 0, color: "var(--text-primary)", display: "grid", gap: 10, fontSize: "0.9375rem" }}>
                      {intelligence.unified_weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                  ) : (
                    <p style={{ color: "var(--text-muted)" }}>No specific weaknesses identified.</p>
                  )}
                </div>

                <div style={S.card}>
                  <h3 style={S.title}><Lightbulb style={{ color: "var(--yellow-400)" }} size={20}/> AI Recommendations</h3>
                  {intelligence?.coaching_recommendations?.length > 0 ? (
                    <div style={{ display: "grid", gap: "0.75rem" }}>
                      {intelligence.coaching_recommendations.map((rec, i) => (
                        <div key={i} style={{ 
                          background: "var(--navy-900)", padding: "1rem", borderRadius: 8, 
                          borderLeft: "3px solid var(--yellow-400)", fontSize: "0.875rem",
                          lineHeight: 1.5
                        }}>
                          {rec}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "var(--text-muted)" }}>No recommendations available.</p>
                  )}
                </div>

              </div>

            </div>
          </>
        )}
        </>
        )}

      </div>
    </div>
  );
}
