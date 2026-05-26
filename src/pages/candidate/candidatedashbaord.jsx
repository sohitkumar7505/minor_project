import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { ArrowRight, Briefcase, Video, Bot, CheckCircle, Clock, Search } from "lucide-react";

export default function DashboardCandidate() {
  const [profile, setProfile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, appsRes] = await Promise.all([
          axios.get("/api/candidate/profile", { withCredentials: true }),
          axios.get("/api/candidate/jobs-applied", { withCredentials: true })
        ]);
        setProfile(profileRes.data.candidate);
        setApplications(appsRes.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getStatusBadge = (status) => {
    switch(status) {
      case 'selected': return <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-bold">Selected</span>;
      case 'rejected': return <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-bold">Rejected</span>;
      case 'interview': return <span className="px-2 py-1 bg-cyan-100 text-cyan-700 rounded text-xs font-bold">Interview</span>;
      case 'shortlisted': return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-bold">Shortlisted</span>;
      default: return <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-bold">Applied</span>;
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-8 p-4">
        {/* Welcome Section */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back{profile?.personalInfo?.name ? `, ${profile.personalInfo.name.split(' ')[0]}` : ''}.
          </h1>
          <p className="text-slate-600 mt-2 text-lg">
            Ready to advance your career? Track your applications or prepare with an AI mock interview.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Quick Action: Mock Interview */}
          <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-3xl p-8 text-white relative overflow-hidden shadow-lg shadow-indigo-200">
            <div className="absolute -right-10 -top-10 w-48 h-48 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-6 backdrop-blur-sm border border-white/20">
                <Video className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-2">AI Mock Interview</h2>
              <p className="text-indigo-100 mb-8 max-w-sm">
                Practice answering behavioral and technical questions with our real-time voice AI interviewer.
              </p>
              <button onClick={() => navigate("/interview")} className="bg-white text-indigo-800 hover:bg-indigo-50 font-bold px-6 py-3 rounded-xl transition-colors inline-flex items-center gap-2">
                Start Practice <ArrowRight size={18} />
              </button>
            </div>
          </div>

          {/* Quick Action: AI Copilot */}
          <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-lg shadow-slate-300">
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center mb-6 border border-slate-700">
                <Bot className="w-6 h-6 text-cyan-400" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Interview Copilot</h2>
              <p className="text-slate-400 mb-8 max-w-sm">
                Provide a GitHub repo or LeetCode problem, and our AI will conduct a deep-dive technical interview.
              </p>
              <button onClick={() => navigate("/ai-interview")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl transition-colors inline-flex items-center gap-2">
                Try Copilot <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Applications Table */}
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
             <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
               <Briefcase className="w-5 h-5 text-indigo-600" /> My Applications
             </h2>
             <button onClick={() => navigate("/candidate/all-jobs")} className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2 rounded-xl text-sm font-bold transition-colors flex items-center gap-2">
               <Search size={16} /> Find Jobs
             </button>
          </div>
          
          {loading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-50 animate-pulse rounded-xl border border-slate-100" />)}
            </div>
          ) : applications.length === 0 ? (
            <div className="p-16 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-50 mb-4 text-indigo-600">
                <Briefcase size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No applications yet</h3>
              <p className="text-slate-500 mb-6 max-w-sm mx-auto">
                You haven't applied to any internships yet. Browse available internships and start your journey!
              </p>
              <button onClick={() => navigate("/candidate/all-jobs")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-xl transition-colors inline-flex items-center gap-2">
                Browse Internships <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Company & Role</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Applied Date</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">AI Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((app) => (
                    <tr key={app._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-700 font-bold text-lg shrink-0 border border-indigo-100">
                            {app.companyId?.companyName?.charAt(0) || app.internshipId?.title?.charAt(0) || <Briefcase size={18} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{app.internshipId?.title || "Unknown Role"}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{app.companyId?.companyName || "Unknown Company"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-1.5 text-sm text-slate-600 font-medium">
                          <Clock size={14} className="text-slate-400" />
                          {new Date(app.appliedAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        {getStatusBadge(app.status)}
                      </td>
                      <td className="px-6 py-5">
                        {app.aiScore ? (
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                               <div className="h-full bg-indigo-500 rounded-full" style={{width: `${app.aiScore}%`}}></div>
                            </div>
                            <span className="text-xs font-bold text-indigo-700">{app.aiScore}/100</span>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-slate-400 italic">Pending analysis</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
