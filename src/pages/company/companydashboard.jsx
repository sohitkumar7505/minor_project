import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { Briefcase, Users, Activity, Plus, ChevronRight, Clock } from "lucide-react";

export default function DashboardCompany() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await axios.get("/api/company/jobs", { withCredentials: true });
        setJobs(Array.isArray(res.data.data) ? res.data.data : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  const activeJobs = jobs.filter(j => !j.deadline || new Date(j.deadline) > new Date());
  
  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Company Dashboard</h1>
            <p className="text-slate-500 mt-2">
              Welcome back! Here's an overview of your hiring activity.
            </p>
          </div>
          <button onClick={() => navigate("/company/create-job")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl transition-colors shadow-sm inline-flex items-center gap-2">
            <Plus size={18} /> Post New Job
          </button>
        </div>

        {/* High-level Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-cyan-50 flex items-center justify-center shrink-0">
              <Briefcase className="text-cyan-600 w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Postings</p>
              <h3 className="text-2xl font-black text-slate-900">{loading ? "..." : jobs.length}</h3>
            </div>
          </div>
          
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
              <Activity className="text-indigo-600 w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Listings</p>
              <h3 className="text-2xl font-black text-slate-900">{loading ? "..." : activeJobs.length}</h3>
            </div>
          </div>
          
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
              <Users className="text-emerald-600 w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Hiring Status</p>
              <h3 className="text-lg font-bold text-emerald-600">Actively Hiring</h3>
            </div>
          </div>
        </div>

        {/* Recent Jobs */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-900">Recent Job Postings</h2>
            <button onClick={() => navigate("/company/jobs")} className="text-sm font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
              View All <ChevronRight size={16} />
            </button>
          </div>
          
          {loading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-50 animate-pulse rounded-xl border border-slate-100" />)}
            </div>
          ) : jobs.length === 0 ? (
            <div className="p-12 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-50 mb-4">
                <Briefcase size={32} className="text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No jobs posted yet</h3>
              <p className="text-slate-500 mb-6 max-w-sm mx-auto">
                Create your first internship posting to start receiving applications from AI-vetted candidates.
              </p>
              <button onClick={() => navigate("/company/create-job")} className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-2 px-6 rounded-lg transition-colors inline-flex items-center gap-2">
                <Plus size={16} /> Create Job
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {jobs.slice(0, 5).map(job => {
                const isExpired = job.deadline && new Date(job.deadline) < new Date();
                
                return (
                  <div key={job._id} className="p-4 sm:p-6 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isExpired ? 'bg-slate-100 text-slate-400' : 'bg-indigo-50 text-indigo-600'}`}>
                        <Briefcase size={20} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">{job.title}</h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                          <span className="bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-600">{job.internshipType}</span>
                          <span>•</span>
                          <span>{job.location}</span>
                          <span>•</span>
                          <span>₹{job.stipend}/mo</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 sm:ml-auto pl-14 sm:pl-0">
                      <div className="flex flex-col items-end hidden sm:flex">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 ${isExpired ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isExpired ? 'bg-red-500' : 'bg-green-500'}`}></span>
                          {isExpired ? 'Closed' : 'Active'}
                        </span>
                        <span className="text-xs text-slate-400 font-medium mt-1 flex items-center gap-1">
                          <Clock size={12} /> {new Date(job.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <button 
                        onClick={() => navigate(`/company/jobs/${job._id}/applicants`)}
                        className="bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 text-slate-700 font-bold py-2 px-4 rounded-lg text-sm transition-colors whitespace-nowrap"
                      >
                        View Applicants
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
