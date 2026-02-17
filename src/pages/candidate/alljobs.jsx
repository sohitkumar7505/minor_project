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

  useEffect(() => {
    fetchJobs();
    fetchAppliedJobs();
  }, []);

  useEffect(() => {
    filterJobs();
  }, [jobs, searchTerm, selectedType, selectedLocation]);

  const fetchJobs = async () => {
    try {
      const res = await axios.get(
        "http://localhost:3000/api/candidate/all-jobs",
        { withCredentials: true }
      );

      setJobs(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAppliedJobs = async () => {
    try {
      const res = await axios.get(
        "http://localhost:3000/api/candidate/jobs-applied",
        { withCredentials: true }
      );

      const appliedSet = new Set(
        res.data.data.map(app => app.internshipId?._id).filter(id => id)
      );
      setAppliedJobs(appliedSet);
    } catch (error) {
      console.error("Error fetching applied jobs:", error);
    }
  };

  const filterJobs = () => {
    let filtered = jobs;

    if (searchTerm) {
      filtered = filtered.filter(job =>
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.companyId?.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.companyId?.personalInfo?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedType) {
      filtered = filtered.filter(job => job.internshipType === selectedType);
    }

    if (selectedLocation) {
      filtered = filtered.filter(job =>
        job.location.toLowerCase().includes(selectedLocation.toLowerCase())
      );
    }

    setFilteredJobs(filtered);
  };

  const handleApply = async (jobId) => {
    setApplying(jobId);

    try {
      const res = await axios.post(
        "http://localhost:3000/api/candidate/apply",
        { internshipId: jobId },
        { withCredentials: true }
      );

      alert(res.data.message);
      setAppliedJobs(prev => new Set([...prev, jobId]));
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Failed to apply"
      );
    } finally {
      setApplying(null);
    }
  };

  const uniqueTypes = [...new Set(jobs.map(job => job.internshipType).filter(Boolean))];
  const uniqueLocations = [...new Set(jobs.map(job => job.location).filter(Boolean))];

  if (loading) {
    return (
      <>
        <CandidateNavbar />
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-xl">Loading jobs...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <CandidateNavbar />
      <div className="bg-gray-100 min-h-[calc(100vh-64px)] p-6">
        <h2 className="text-2xl font-bold mb-6">
          All Available Jobs
        </h2>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <input
                type="text"
                placeholder="Search jobs, companies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type
              </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              >
                <option value="">All Types</option>
                {uniqueTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location
              </label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              >
                <option value="">All Locations</option>
                {uniqueLocations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedType("");
                  setSelectedLocation("");
                }}
                className="w-full bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Results count */}
        <div className="mb-4">
          <p className="text-gray-600">
            Showing {filteredJobs.length} of {jobs.length} jobs
          </p>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              {jobs.length === 0 ? "No jobs available at the moment." : "No jobs match your filters."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {filteredJobs.map((job) => (
              <div
                key={job._id}
                className="bg-white rounded-xl shadow p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">
                      {job.title}
                    </h3>

                    <p className="text-gray-600 mb-2">
                      {job.companyId?.companyName ||
                        job.companyId?.personalInfo?.name}
                    </p>

                    <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                      {job.description}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Location:</span>{" "}
                        {job.location}
                      </div>
                      <div>
                        <span className="font-medium">Type:</span>{" "}
                        {job.internshipType}
                      </div>
                      <div>
                        <span className="font-medium">Stipend:</span>{" "}
                        ₹{job.stipend}
                      </div>
                      <div>
                        <span className="font-medium">Duration:</span>{" "}
                        {job.durationMonths} months
                      </div>
                    </div>

                    {job.deadline && (
                      <div className="mt-2 text-sm text-gray-500">
                        <span className="font-medium">Deadline:</span>{" "}
                        {new Date(job.deadline).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  <div className="ml-4 flex flex-col items-end space-y-2">
                    {appliedJobs.has(job._id) ? (
                      <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                        Applied
                      </span>
                    ) : (
                      <button
                        onClick={() => handleApply(job._id)}
                        disabled={applying === job._id}
                        className="bg-black text-white px-6 py-2 rounded-lg hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {applying === job._id
                          ? "Applying..."
                          : "Apply Now"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default AllJobs;
