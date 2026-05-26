import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { Briefcase, MapPin, Calendar, Clock, Plus, Users, SearchX, CheckCircle, Clock3 } from "lucide-react";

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
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6 p-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">My Job Listings</h1>
            <p className="text-slate-500 mt-2">
              {jobs.length} internship{jobs.length !== 1 ? "s" : ""} posted
            </p>
          </div>
          <button onClick={() => navigate("/company/create-job")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl transition-colors shadow-sm inline-flex items-center gap-2">
            <Plus size={18} /> Post New Job
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-56 bg-slate-100 animate-pulse rounded-2xl border border-slate-200" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center shadow-sm max-w-2xl mx-auto mt-12">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-50 mb-6">
              <SearchX size={40} className="text-slate-400" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">No listings yet</h3>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
              Post your first internship to start receiving applications from AI-vetted candidates.
            </p>
            <button onClick={() => navigate("/company/create-job")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl transition-colors shadow-sm inline-flex items-center gap-2">
              <Plus size={18} /> Post First Internship
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => {
              const isExpired = job.deadline && new Date(job.deadline) < new Date();
              
              return (
                <div
                  key={job._id}
                  className="bg-white border border-slate-200 hover:border-indigo-200 hover:shadow-md rounded-2xl p-6 transition-all flex flex-col group relative overflow-hidden"
                >
                  {/* Status Indicator */}
                  <div className={`absolute top-0 right-0 w-2 h-full ${isExpired ? 'bg-red-400' : 'bg-green-400'}`}></div>

                  <div className="flex-1 pr-4">
                    <h3 className="font-bold text-lg text-slate-900 mb-3 group-hover:text-indigo-700 transition-colors line-clamp-1" title={job.title}>
                      {job.title}
                    </h3>
                    
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span className="bg-cyan-50 text-cyan-700 border border-cyan-100 text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1">
                        <Briefcase size={12} /> {job.internshipType}
                      </span>
                      <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold px-2.5 py-1 rounded-md">
                        ₹{job.stipend}/mo
                      </span>
                      {job.durationMonths && (
                        <span className="bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold px-2.5 py-1 rounded-md">
                          {job.durationMonths}m
                        </span>
                      )}
                    </div>
                    
                    <p className="text-sm font-medium text-slate-500 flex items-center gap-2 mb-3">
                      <MapPin size={14} className="text-slate-400" /> {job.location}
                    </p>
                    
                    {job.description && (
                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-4">
                        {job.description}
                      </p>
                    )}
                    
                    <div className="flex flex-col gap-1.5 mt-auto">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                        <Calendar size={12} /> Posted {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : "—"}
                      </div>
                      {job.deadline && (
                        <div className={`flex items-center gap-2 text-xs font-bold ${isExpired ? 'text-red-500' : 'text-orange-500'}`}>
                          <Clock3 size={12} /> Deadline: {new Date(job.deadline).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="pt-5 mt-5 border-t border-slate-100 flex justify-between items-center">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
                      <div className={`flex items-center gap-1 ${isExpired ? 'text-red-600' : 'text-green-600'}`}>
                        {isExpired ? <span className="w-2 h-2 rounded-full bg-red-500" /> : <span className="w-2 h-2 rounded-full bg-green-500" />}
                        {isExpired ? "Closed" : "Active"}
                      </div>
                    </div>
                    <button
                      onClick={() => navigate(`/company/jobs/${job._id}/applicants`)}
                      className="bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-bold py-2 px-4 rounded-lg text-sm transition-colors flex items-center gap-2 border border-slate-200 hover:border-indigo-200"
                    >
                      <Users size={16} /> Applicants
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default PostedInternships;
