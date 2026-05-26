import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { ChevronLeft, Briefcase, MapPin, DollarSign, Award, Users, Filter, Check, X, Star, Calendar, RefreshCw, FileText } from "lucide-react";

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
      const res = await axios.get(`/api/company/jobs/${jobId}/applicants?sort=${sortBy}`, { withCredentials: true });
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
      const res = await axios.put(`/api/company/jobs/${jobId}/applicants/${applicationId}/status`, { status: newStatus }, { withCredentials: true });
      setApplicants(prev => prev.map(app => app._id === applicationId ? res.data.data : app));
    } catch { alert("Failed to update status"); }
    finally { setUpdating(null); }
  };

  const handleRescore = async (applicationId) => {
    setRescoring(applicationId);
    try {
      const res = await axios.post(`/api/company/jobs/${jobId}/applicants/${applicationId}/rescore`, {}, { withCredentials: true });
      const { aiScore, aiRemarks } = res.data.data;
      setApplicants(prev => prev.map(app => app._id === applicationId ? { ...app, aiScore, aiRemarks } : app));
    } catch { alert("Rescore failed"); }
    finally { setRescoring(null); }
  };

  const filtered = statusFilter === "all" ? applicants : applicants.filter(a => (a.status || "applied") === statusFilter);
  const topScore = applicants.length > 0 ? Math.max(...applicants.map(a => a.aiScore || 0)) : 0;

  const STATUS_ACTIONS = ["shortlisted", "interview", "selected", "rejected"];
  const FILTER_OPTIONS = ["all", "applied", "shortlisted", "interview", "selected", "rejected"];

  const getScoreColor = (score) => {
    if (score >= 75) return "text-emerald-600 bg-emerald-50 border-emerald-200";
    if (score >= 50) return "text-yellow-600 bg-yellow-50 border-yellow-200";
    if (score >= 25) return "text-orange-600 bg-orange-50 border-orange-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getScoreBarColor = (score) => {
    if (score >= 75) return "bg-emerald-500";
    if (score >= 50) return "bg-yellow-500";
    if (score >= 25) return "bg-orange-500";
    return "bg-red-500";
  };

  const getStatusStyle = (status) => {
    switch(status) {
      case "selected": return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "rejected": return "bg-red-100 text-red-700 border-red-200";
      case "shortlisted": return "bg-amber-100 text-amber-700 border-amber-200";
      case "interview": return "bg-cyan-100 text-cyan-700 border-cyan-200";
      default: return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        
        {/* Back navigation */}
        <button 
          onClick={() => navigate("/company/dashboard")}
          className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-medium transition-colors text-sm"
        >
          <ChevronLeft size={16} /> Back to Dashboard
        </button>

        {/* Job Header */}
        {job ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl font-black text-slate-900 mb-3">{job.title}</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
                <span className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <MapPin size={16} className="text-slate-400" /> {job.location}
                </span>
                <span className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <DollarSign size={16} className="text-slate-400" /> ₹{job.stipend?.toLocaleString()}/mo
                </span>
                <span className="flex items-center gap-1.5 text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100">
                  <Briefcase size={16} className="text-indigo-500" /> {job.internshipType}
                </span>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center min-w-[120px]">
                <p className="text-xs font-bold text-slate-500 uppercase mb-1">Applicants</p>
                <p className="text-2xl font-black text-indigo-600">{applicants.length}</p>
              </div>
              {topScore > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center min-w-[120px]">
                  <p className="text-xs font-bold text-emerald-600 uppercase mb-1 flex items-center justify-center gap-1">
                    <Award size={14} /> Top Score
                  </p>
                  <p className="text-2xl font-black text-emerald-700">{topScore}/100</p>
                </div>
              )}
            </div>
          </div>
        ) : loading ? (
          <div className="h-32 bg-slate-200 animate-pulse rounded-2xl" />
        ) : null}

        {/* Filters and Sort */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2 flex items-center gap-1">
              <Filter size={14} /> Filter
            </span>
            {FILTER_OPTIONS.map(status => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-sm font-bold capitalize whitespace-nowrap transition-colors ${
                  statusFilter === status 
                    ? "bg-indigo-600 text-white shadow-sm" 
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                {status === "all" ? "All" : status}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2">Sort by</span>
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button 
                onClick={() => setSortBy("score")}
                className={`px-3 py-1.5 rounded-md text-sm font-bold transition-colors ${
                  sortBy === "score" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                AI Score
              </button>
              <button 
                onClick={() => setSortBy("date")}
                className={`px-3 py-1.5 rounded-md text-sm font-bold transition-colors ${
                  sortBy === "date" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Date
              </button>
            </div>
          </div>
        </div>

        {/* Applicants List */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <Users size={18} className="text-indigo-600" />
              Applicant Pool {loading ? "" : `(${filtered.length})`}
            </h2>
            {sortBy === "score" && !loading && applicants.length > 0 && (
              <span className="text-xs font-medium text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
                Ranked by AI match score
              </span>
            )}
          </div>

          {loading ? (
            <div className="divide-y divide-slate-100">
              {[1, 2, 3].map(i => (
                <div key={i} className="p-6 flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-200 animate-pulse shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 bg-slate-200 animate-pulse rounded w-1/4" />
                    <div className="h-4 bg-slate-200 animate-pulse rounded w-1/3" />
                    <div className="h-10 bg-slate-100 animate-pulse rounded-lg w-full mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-16 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-50 mb-4 border border-slate-100">
                <Users size={32} className="text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No applicants found</h3>
              <p className="text-slate-500 max-w-sm mx-auto">
                {statusFilter === "all" 
                  ? "Applications will appear here once candidates apply." 
                  : `No applications found with status '${statusFilter}'.`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((application, idx) => {
                const cand = application.candidateId;
                const score = application.aiScore || 0;
                const isTop = sortBy === "score" && idx === 0 && score > 0;

                return (
                  <div 
                    key={application._id} 
                    className={`p-6 transition-colors hover:bg-slate-50 flex flex-col lg:flex-row gap-6 ${isTop ? 'bg-indigo-50/30' : ''}`}
                  >
                    {/* Left: Avatar & Rank */}
                    <div className="flex flex-col items-center gap-3 shrink-0">
                      {sortBy === "score" && (
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                          isTop ? "bg-gradient-to-br from-amber-300 to-orange-400 text-white shadow-md shadow-orange-200" : "bg-slate-100 text-slate-500"
                        }`}>
                          {isTop ? "🥇" : `#${idx + 1}`}
                        </div>
                      )}
                      
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-black shadow-md">
                        {cand?.personalInfo?.name?.[0]?.toUpperCase() || "?"}
                      </div>
                    </div>

                    {/* Middle: Info & Score */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap justify-between items-start gap-4 mb-3">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900 truncate">
                            {cand?.personalInfo?.name || "Unknown Candidate"}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mt-1">
                            <span className="truncate max-w-[200px]">{cand?.personalInfo?.email || "No email"}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1"><MapPin size={14} /> {cand?.personalInfo?.location || "No location"}</span>
                          </div>
                        </div>
                        
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border capitalize ${getStatusStyle(application.status || "applied")}`}>
                          {application.status || "applied"}
                        </span>
                      </div>

                      {/* AI Score */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex justify-between items-end mb-2">
                              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">AI Match Score</span>
                              <span className={`text-sm font-black px-2 py-0.5 rounded border ${getScoreColor(score)}`}>
                                {score}/100
                              </span>
                            </div>
                            <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full transition-all duration-1000 ${getScoreBarColor(score)}`} style={{ width: `${score}%` }} />
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-4 text-xs font-medium text-slate-500 bg-white px-3 py-2 rounded-lg border border-slate-200 shrink-0">
                            <span className="flex items-center gap-1"><Award size={14} className="text-indigo-400"/> {cand?.experienceLevel || "N/A"}</span>
                            <div className="w-px h-4 bg-slate-200" />
                            <span className="flex items-center gap-1"><Calendar size={14} className="text-indigo-400"/> {new Date(application.appliedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        
                        {application.aiRemarks && (
                          <div className="mt-3 text-sm text-slate-600 bg-white border border-slate-200 p-3 rounded-lg leading-relaxed flex gap-2">
                            <span className="shrink-0 text-indigo-500">🤖</span> 
                            <span>{application.aiRemarks}</span>
                          </div>
                        )}
                      </div>

                      {/* Skills */}
                      {cand?.skills?.technical?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {cand.skills.technical.slice(0, 8).map((skill, i) => (
                            <span key={i} className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-1 rounded-md text-xs font-semibold">
                              {skill}
                            </span>
                          ))}
                          {cand.skills.technical.length > 8 && (
                            <span className="bg-slate-100 text-slate-500 px-2 py-1 rounded-md text-xs font-semibold">
                              +{cand.skills.technical.length - 8}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        {/* Status Buttons */}
                        <div className="flex flex-wrap gap-2">
                          {STATUS_ACTIONS.map(status => {
                            if (application.status === status) return null;
                            
                            let btnClass = "bg-white border hover:bg-slate-50 text-slate-700 border-slate-200";
                            let Icon = null;
                            
                            if (status === "selected") { btnClass = "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"; Icon = Check; }
                            else if (status === "rejected") { btnClass = "bg-red-50 hover:bg-red-100 text-red-700 border-red-200"; Icon = X; }
                            else if (status === "shortlisted") { btnClass = "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200"; Icon = Star; }
                            
                            return (
                              <button
                                key={status}
                                onClick={() => updateStatus(application._id, status)}
                                disabled={updating === application._id}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors flex items-center gap-1 ${btnClass} disabled:opacity-50`}
                              >
                                {updating === application._id ? (
                                  <RefreshCw size={14} className="animate-spin" />
                                ) : Icon ? (
                                  <Icon size={14} />
                                ) : null}
                                {status}
                              </button>
                            );
                          })}
                        </div>
                        
                        <div className="flex-1" />
                        
                        {/* Right side actions */}
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRescore(application._id)}
                            disabled={rescoring === application._id}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-200 transition-colors flex items-center gap-1 disabled:opacity-50"
                          >
                            <RefreshCw size={14} className={rescoring === application._id ? "animate-spin" : ""} />
                            Rescore
                          </button>
                          
                          {cand?.resume?.resumeUrl && (
                            <a
                              href={`/api/candidate/resume/raw/${cand._id}`}
                              target="_blank" 
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors flex items-center gap-1"
                            >
                              <FileText size={14} /> Resume
                            </a>
                          )}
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
    </AppLayout>
  );
};

export default JobApplicants;
