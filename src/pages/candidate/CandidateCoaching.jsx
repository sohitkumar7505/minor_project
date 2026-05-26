import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { 
  TrendingUp, 
  AlertCircle,
  Lightbulb,
  History,
  Target,
  Trophy,
  ArrowRight,
  Clock,
  Star,
  Layers,
  Bot,
} from "lucide-react";

// ── helpers ─────────────────────────────────────────────────────────────────

function ScoreRing({ score }) {
  const pct   = Math.min(100, Math.max(0, score || 0));
  const color  = pct >= 80 ? "#10b981" : pct >= 60 ? "#f59e0b" : "#ef4444";
  const r = 20, circ = 2 * Math.PI * r;
  const dash  = (pct / 100) * circ;
  return (
    <div className="relative w-14 h-14 shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r={r} fill="none" stroke="#f1f5f9" strokeWidth="4" />
        <circle cx="24" cy="24" r={r} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-black" style={{ color }}>
        {Math.round(pct)}
      </span>
    </div>
  );
}

function ModeBadge({ mode }) {
  return mode === "mock"
    ? <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"><Bot size={10}/>Mock</span>
    : <span className="px-2 py-0.5 bg-cyan-50 text-cyan-700 border border-cyan-100 rounded-full text-[10px] font-bold uppercase tracking-wider">Real</span>;
}

function DiffBadge({ diff }) {
  const map = { easy:"bg-green-50 text-green-700 border-green-100", medium:"bg-yellow-50 text-yellow-700 border-yellow-100", hard:"bg-red-50 text-red-700 border-red-100" };
  return <span className={`px-2 py-0.5 border rounded-full text-[10px] font-bold capitalize ${map[diff] || "bg-slate-50 text-slate-600 border-slate-100"}`}>{diff}</span>;
}

function RecoBadge({ reco }) {
  if (!reco) return null;
  const color = reco.toLowerCase().includes("strong yes") ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : reco.toLowerCase().includes("yes") ? "bg-green-50 text-green-700 border-green-200"
    : reco.toLowerCase() === "maybe"    ? "bg-yellow-50 text-yellow-700 border-yellow-200"
    : "bg-red-50 text-red-700 border-red-200";
  return <span className={`px-2 py-0.5 border rounded-full text-[10px] font-bold ${color}`}>{reco}</span>;
}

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

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Growth & Coaching
            </h1>
            <p className="text-slate-500 mt-2">
              AI-driven insights to help you ace your next interview.
            </p>
          </div>
          <button onClick={() => navigate("/interview")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl transition-colors shadow-sm whitespace-nowrap">
            Start Mock Interview
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-medium">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-6">
            <div className="h-72 bg-slate-100 animate-pulse rounded-2xl border border-slate-200" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-64 bg-slate-100 animate-pulse rounded-2xl border border-slate-200" />
              <div className="h-64 bg-slate-100 animate-pulse rounded-2xl border border-slate-200" />
            </div>
          </div>
        ) : !coachingData || coachingData.interviewCount === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-50 mb-6">
              <Target size={40} className="text-slate-400" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">No Data Yet</h3>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
              Complete at least one mock or real AI interview to unlock your coaching profile and track your growth.
            </p>
            <button onClick={() => navigate("/interview")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl transition-colors shadow-sm inline-flex items-center gap-2">
              Take a Mock Interview <ArrowRight size={18} />
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Top Row: Chart + Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              
              {/* Chart */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-xl bg-cyan-50 flex items-center justify-center shrink-0">
                    <TrendingUp className="text-cyan-600 w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Score Progression</h3>
                </div>
                
                {chartData.length > 0 ? (
                  <div className="h-72 w-full">
                    <ResponsiveContainer>
                      <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 10]} tickLine={false} axisLine={false} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                          itemStyle={{ fontSize: 14, fontWeight: 700 }}
                        />
                        <Line type="monotone" dataKey="Technical" stroke="#06b6d4" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        <Line type="monotone" dataKey="Communication" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Confidence" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-72 flex items-center justify-center text-slate-400 font-medium">
                    Not enough data for chart
                  </div>
                )}
                <div className="flex flex-wrap justify-center gap-6 mt-6">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-600"><span className="w-3 h-3 rounded-full bg-cyan-500"/> Technical</span>
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-600"><span className="w-3 h-3 rounded-full bg-indigo-500"/> Communication</span>
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-600"><span className="w-3 h-3 rounded-full bg-emerald-500"/> Confidence</span>
                </div>
              </div>

              {/* Stats & Strengths */}
              <div className="flex flex-col gap-6">
                <div className="bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-sm text-yellow-500">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">AI Summary</h3>
                  </div>
                  <div className="text-5xl font-black text-slate-900 mb-1">
                    {coachingData.interviewCount}
                  </div>
                  <p className="text-slate-500 font-medium mb-6">Interviews Completed</p>
                  
                  <div className="border-t border-indigo-200/50 pt-4 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-600">Trend</span>
                    <span className={`px-3 py-1 text-xs font-bold rounded-full capitalize ${
                      coachingData.trend === 'improving' ? 'bg-green-100 text-green-700' : 
                      coachingData.trend === 'declining' ? 'bg-red-100 text-red-700' : 
                      'bg-indigo-100 text-indigo-700'
                    }`}>
                      {coachingData.trend || "Stable"}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                  <h4 className="font-bold text-emerald-600 uppercase tracking-wider text-sm mb-4">Top Strengths</h4>
                  {coachingData.strengths?.length > 0 ? (
                    <ul className="space-y-3">
                      {coachingData.strengths.slice(0, 3).map((s, i) => (
                        <li key={i} className="flex gap-3 text-sm font-medium text-slate-700 leading-relaxed">
                          <span className="text-emerald-500 shrink-0">✓</span> {s}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-500 italic">Keep practicing to build strengths.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Row: Coaching & History */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Recommendations */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-yellow-50 flex items-center justify-center shrink-0">
                    <Lightbulb className="text-yellow-600 w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Recommendations</h3>
                </div>
                
                {coachingData.weakTopics?.length > 0 && (
                  <div className="mb-8">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-red-500 mb-3">Focus Areas</h4>
                    <div className="flex flex-wrap gap-2">
                      {coachingData.weakTopics.map(topic => (
                        <span key={topic} className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-100 rounded-lg text-sm font-bold">{topic}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">Action Items</h4>
                  {coachingData.coaching?.length > 0 ? (
                    <div className="space-y-4">
                      {coachingData.coaching.map((item, i) => (
                        <div key={i} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl border-l-4 border-l-yellow-400 text-sm font-medium text-slate-700 leading-relaxed">
                          {item}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm italic">No specific recommendations right now. You're doing great!</p>
                  )}
                </div>
              </div>

              {/* History */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col max-h-[600px]">
                <div className="flex items-center gap-3 mb-6 shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                    <History className="text-indigo-600 w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-slate-900">Recent Interviews</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Your latest mock &amp; real sessions</p>
                  </div>
                  <button
                    onClick={() => navigate("/interview")}
                    className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap"
                  >
                    <Bot size={12} /> New Mock
                  </button>
                </div>

                <div className="overflow-y-auto pr-1 space-y-3">
                  {historyData?.length > 0 ? historyData.map((r, idx) => (
                    <div
                      key={r._id || idx}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-4 hover:border-indigo-300 hover:shadow-sm transition-all group"
                    >
                      {/* Top row: score ring + title + date */}
                      <div className="flex items-start gap-4">
                        <ScoreRing score={r.overallScore} />

                        <div className="flex-1 min-w-0">
                          {/* Title row */}
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <ModeBadge mode={r.mode} />
                              <DiffBadge diff={r.difficulty} />
                            </div>
                            <span className="text-[10px] font-semibold text-slate-400 shrink-0 bg-white border border-slate-100 px-2 py-0.5 rounded-full">
                              {new Date(r.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"2-digit" })}
                            </span>
                          </div>

                          {/* Performance + Recommendation */}
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            {r.performanceLevel && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                                <Layers size={10} className="text-indigo-400" />
                                {r.performanceLevel}
                              </span>
                            )}
                            <RecoBadge reco={r.hiringRecommendation} />
                          </div>

                          {/* Stats row */}
                          <div className="flex items-center gap-4 text-[11px] text-slate-500 font-medium">
                            {r.totalRounds != null && (
                              <span className="flex items-center gap-1">
                                <Star size={10} className="text-yellow-400" />
                                {r.totalRounds} round{r.totalRounds !== 1 ? "s" : ""}
                              </span>
                            )}
                            {r.averageScore != null && (
                              <span className="flex items-center gap-1">
                                Avg&nbsp;
                                <span className="font-bold text-slate-700">{Number(r.averageScore).toFixed(1)}/10</span>
                              </span>
                            )}
                            {r.durationMins != null && (
                              <span className="flex items-center gap-1">
                                <Clock size={10} />
                                {r.durationMins} min
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center mb-3">
                        <Bot size={28} className="text-indigo-400" />
                      </div>
                      <p className="text-sm font-semibold text-slate-700 mb-1">No interviews yet</p>
                      <p className="text-xs text-slate-400 mb-4">Complete a mock interview to see your history here.</p>
                      <button onClick={() => navigate("/interview")} className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg transition-colors flex items-center gap-1">
                        Start Mock Interview <ArrowRight size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}
      </div>
    </AppLayout>
  );
}
