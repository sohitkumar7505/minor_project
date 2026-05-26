import { useEffect, useState } from "react";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { Search, MapPin, Briefcase, Filter, CheckCircle, RefreshCw, Building2 } from "lucide-react";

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

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6 p-6">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Browse Internships</h1>
          <p className="text-slate-500 mt-2">
            {filteredJobs.length} {filteredJobs.length === 1 ? 'opportunity' : 'opportunities'} available
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by title, company..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-9 pr-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm"
              />
            </div>
          </div>
          <div className="w-full md:w-48">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Type</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm appearance-none"
            >
              <option value="">All Types</option>
              {uniqueTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="w-full md:w-48">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Location</label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm appearance-none"
            >
              <option value="">All Locations</option>
              {uniqueLocations.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <button
            onClick={() => { setSearchTerm(""); setSelectedType(""); setSelectedLocation(""); }}
            className="w-full md:w-auto bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl py-2.5 px-6 transition-colors text-sm"
          >
            Clear
          </button>
        </div>

        {/* Job Cards */}
        {loading ? (
          <div className="space-y-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-36 bg-slate-100 animate-pulse rounded-2xl border border-slate-200" />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {jobs.length === 0 ? "No jobs available yet" : "No results match your filters"}
            </h3>
            <p className="text-slate-500 text-sm">
              {jobs.length === 0 ? "Check back soon for new opportunities." : "Try adjusting your search criteria."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredJobs.map((job) => (
              <div
                key={job._id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all flex flex-col md:flex-row gap-6 justify-between items-start"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                      <Building2 size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>
                      <p className="text-sm text-slate-500 font-medium">
                        {job.companyId?.companyName || "Company"} • {job.location}
                      </p>
                    </div>
                  </div>

                  {job.description && (
                    <p className="text-sm text-slate-600 mb-4 line-clamp-2 leading-relaxed">
                      {job.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold px-2.5 py-1 rounded-md">
                      ₹{job.stipend}/mo
                    </span>
                    <span className="bg-cyan-50 text-cyan-700 border border-cyan-100 text-xs font-bold px-2.5 py-1 rounded-md">
                      {job.internshipType}
                    </span>
                    {job.durationMonths && (
                      <span className="bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold px-2.5 py-1 rounded-md">
                        {job.durationMonths} months
                      </span>
                    )}
                    {job.deadline && (
                      <span className="bg-yellow-50 text-yellow-700 border border-yellow-100 text-xs font-bold px-2.5 py-1 rounded-md">
                        Deadline: {new Date(job.deadline).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 w-full md:w-auto">
                  {appliedJobs.has(job._id) ? (
                    <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 font-bold text-sm px-4 py-2.5 rounded-xl w-full md:w-auto justify-center">
                      <CheckCircle size={16} /> Applied
                    </span>
                  ) : (
                    <button
                      onClick={() => handleApply(job._id)}
                      disabled={applying === job._id}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-6 py-2.5 rounded-xl transition-colors shadow-sm w-full md:w-auto flex items-center justify-center gap-2"
                    >
                      {applying === job._id ? (
                        <><RefreshCw size={16} className="animate-spin" /> Applying...</>
                      ) : "Apply Now"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default AllJobs;
