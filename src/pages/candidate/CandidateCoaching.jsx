import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import CandidateNavbar from "../../components/candidate/navbar";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { 
  TrendingUp, 
  AlertCircle,
  Lightbulb,
  History,
  Target,
  Trophy,
  ArrowRight
} from "lucide-react";

export default function CandidateCoaching() {
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [coachingData, setCoachingData] = useState(null);
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        // 1. Get profile to get candidate ID
        const profileRes = await axios.get("/api/candidate/profile", { withCredentials: true });
        const candidateId = profileRes.data._id;
        setCandidate(profileRes.data);

        // 2. Fetch Coaching & Growth
        const [coachingRes, historyRes] = await Promise.allSettled([
          axios.get(`/api/memory/coaching/${candidateId}`, { withCredentials: true }),
          axios.get(`/api/memory/history/${candidateId}`, { withCredentials: true })
        ]);

        if (coachingRes.status === "fulfilled") setCoachingData(coachingRes.value.data.data);
        if (historyRes.status === "fulfilled") setHistoryData(historyRes.value.data.data);
        
      } catch (err) {
        setError("Failed to load coaching data.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);

  const formatChartData = () => {
    if (!coachingData?.growthTimeline) return [];
    return coachingData.growthTimeline.map((g, i) => ({
      name: `Int ${i + 1}`,
      Technical: g.technicalScore || 0,
      Communication: g.communicationScore || 0,
      Confidence: g.confidenceScore || 0,
    }));
  };

  const chartData = formatChartData();

  const S = {
    card: {
      background: "var(--navy-800)",
      border: "1px solid var(--border-default)",
      borderRadius: 16,
      padding: "1.5rem",
    }
  };

  return (
    <div className="dashboard-layout">
      <CandidateNavbar candidateName={candidate?.personalInfo?.name} />
      
      <div className="dashboard-content" style={{ padding: "2rem", maxWidth: 1200, margin: "0 auto" }}>
        
        {/* Header */}
        <div style={{ marginBottom: "2rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{
              fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em",
              background: "linear-gradient(135deg, var(--text-primary), var(--cyan-300))",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>
              Growth & Coaching
            </h2>
            <p style={{ color: "var(--text-muted)", marginTop: 4 }}>
              AI-driven insights to help you ace your next interview.
            </p>
          </div>
          <button onClick={() => navigate("/interview")} className="btn btn-primary">
            Start Mock Interview
          </button>
        </div>

        {error && (
          <div style={{
            background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 10, padding: "1rem", marginBottom: "1.5rem",
            color: "var(--red-400)", display: "flex", gap: 8, alignItems: "center"
          }}>
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ display: "grid", gap: "1.5rem" }}>
            <div className="skeleton" style={{ height: 300, borderRadius: 16 }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
              <div className="skeleton" style={{ height: 250, borderRadius: 16 }} />
              <div className="skeleton" style={{ height: 250, borderRadius: 16 }} />
            </div>
          </div>
        ) : !coachingData || coachingData.interviewCount === 0 ? (
          <div style={{ ...S.card, textAlign: "center", padding: "4rem 2rem" }}>
            <Target size={48} style={{ color: "var(--text-muted)", marginBottom: "1rem" }} />
            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.5rem" }}>No Data Yet</h3>
            <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
              Complete at least one mock or real AI interview to unlock your coaching profile.
            </p>
            <button onClick={() => navigate("/interview")} className="btn btn-primary">
              Take a Mock Interview
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "1.5rem" }}>
            
            {/* Top Row: Chart + Overview */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "1.5rem", alignItems: "start" }}>
              
              {/* Chart */}
              <div style={S.card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "1.5rem" }}>
                  <TrendingUp style={{ color: "var(--cyan-400)" }} size={20} />
                  <h3 style={{ fontWeight: 700, fontSize: "1.1rem" }}>Score Progression</h3>
                </div>
                {chartData.length > 0 ? (
                  <div style={{ height: 280, width: "100%" }}>
                    <ResponsiveContainer>
                      <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                        <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
                        <YAxis stroke="var(--text-muted)" fontSize={12} domain={[0, 10]} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "var(--navy-900)", border: "1px solid var(--border-default)", borderRadius: 8 }}
                          itemStyle={{ fontSize: 14, fontWeight: 600 }}
                        />
                        <Line type="monotone" dataKey="Technical" stroke="#06b6d4" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        <Line type="monotone" dataKey="Communication" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Confidence" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div style={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                    Not enough data for chart
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem", marginTop: "1rem" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.875rem" }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: "#06b6d4" }}/> Technical</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.875rem" }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: "#8b5cf6" }}/> Communication</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.875rem" }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: "#10b981" }}/> Confidence</span>
                </div>
              </div>

              {/* Stats & Strengths */}
              <div style={{ display: "grid", gap: "1.5rem" }}>
                <div style={{ ...S.card, background: "linear-gradient(135deg, rgba(6,182,212,0.1), rgba(139,92,246,0.1))" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "1rem" }}>
                    <Trophy style={{ color: "var(--yellow-400)" }} size={20} />
                    <h3 style={{ fontWeight: 700, fontSize: "1.1rem" }}>AI Summary</h3>
                  </div>
                  <div style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "0.25rem" }}>
                    {coachingData.interviewCount}
                  </div>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1rem" }}>Interviews Completed</p>
                  
                  <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "1rem" }}>
                    <h4 style={{ fontSize: "0.875rem", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Trend</h4>
                    <span className={`badge ${coachingData.trend === 'improving' ? 'badge-green' : coachingData.trend === 'declining' ? 'badge-red' : 'badge-purple'}`} style={{ textTransform: "capitalize" }}>
                      {coachingData.trend || "Stable"}
                    </span>
                  </div>
                </div>

                <div style={S.card}>
                  <h4 style={{ fontWeight: 600, marginBottom: "0.75rem", color: "var(--green-400)" }}>Top Strengths</h4>
                  {coachingData.strengths?.length > 0 ? (
                    <ul style={{ paddingLeft: "1.25rem", margin: 0, fontSize: "0.875rem", color: "var(--text-primary)", display: "flex", flexDirection: "column", gap: 8 }}>
                      {coachingData.strengths.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  ) : (
                    <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>Keep practicing to build strengths.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Row: Coaching & History */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
              
              {/* Recommendations */}
              <div style={S.card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "1.5rem" }}>
                  <Lightbulb style={{ color: "var(--yellow-400)" }} size={20} />
                  <h3 style={{ fontWeight: 700, fontSize: "1.1rem" }}>Coaching Recommendations</h3>
                </div>
                
                {coachingData.weakTopics?.length > 0 && (
                  <div style={{ marginBottom: "1.5rem" }}>
                    <h4 style={{ fontSize: "0.8125rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--red-400)", marginBottom: "0.75rem", fontWeight: 600 }}>Focus Areas</h4>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {coachingData.weakTopics.map(topic => (
                        <span key={topic} className="badge badge-red">{topic}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h4 style={{ fontSize: "0.8125rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)", marginBottom: "0.75rem", fontWeight: 600 }}>Action Items</h4>
                  {coachingData.coaching?.length > 0 ? (
                    <div style={{ display: "grid", gap: "0.75rem" }}>
                      {coachingData.coaching.map((item, i) => (
                        <div key={i} style={{ 
                          background: "var(--navy-900)", padding: "1rem", borderRadius: 8, 
                          borderLeft: "3px solid var(--yellow-400)", fontSize: "0.9375rem" 
                        }}>
                          {item}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "var(--text-muted)", fontSize: "0.9375rem" }}>No specific recommendations right now. You're doing great!</p>
                  )}
                </div>
              </div>

              {/* History */}
              <div style={S.card}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <History style={{ color: "var(--purple-400)" }} size={20} />
                    <h3 style={{ fontWeight: 700, fontSize: "1.1rem" }}>Recent Interviews</h3>
                  </div>
                </div>

                <div style={{ display: "grid", gap: "1rem" }}>
                  {historyData?.length > 0 ? historyData.map(session => (
                    <div key={session._id} style={{
                      background: "var(--navy-900)", border: "1px solid var(--border-default)",
                      borderRadius: 12, padding: "1.25rem",
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                        <div style={{ fontWeight: 600 }}>{session.role || session.type}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          {new Date(session.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      
                      {session.report && (
                        <div style={{
                          background: "rgba(0,0,0,0.2)", padding: "0.75rem", borderRadius: 6,
                          fontSize: "0.875rem", color: "var(--text-muted)",
                          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden"
                        }}>
                          {typeof session.report === 'string' ? session.report : JSON.stringify(session.report)}
                        </div>
                      )}
                    </div>
                  )) : (
                    <p style={{ color: "var(--text-muted)" }}>No interview history found.</p>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}
      </div>
    </div>
  );
}
