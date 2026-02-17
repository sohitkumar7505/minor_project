import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import CandidateNavbar from "../../components/candidate/navbar";
import StatCard from "../../components/candidate/statecard";
import QuickInterviewPractice from "../../components/candidate/QuickInterviewPractice";

const DashboardCandidate = () => {
  const [candidate, setCandidate] = useState(null);
  const [matchedJobs, setMatchedJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch all data in parallel for better performance
        const [profileRes, matchedRes, appliedRes] = await Promise.allSettled([
          axios.get("http://localhost:3000/api/candidate/profile", { withCredentials: true }),
          axios.get("http://localhost:3000/api/candidate/jobs-matched", { withCredentials: true }),
          axios.get("http://localhost:3000/api/candidate/jobs-applied", { withCredentials: true })
        ]);

        // Handle profile
        if (profileRes.status === 'fulfilled') {
          setCandidate(profileRes.value.data);
        } else {
          console.error("Profile fetch error:", profileRes.reason);
          setError("Failed to load profile");
        }

        // Handle matched jobs
        if (matchedRes.status === 'fulfilled') {
          setMatchedJobs(
            Array.isArray(matchedRes.value.data.data)
              ? matchedRes.value.data.data
              : []
          );
        } else {
          console.error("Matched jobs fetch error:", matchedRes.reason);
          setMatchedJobs([]);
        }

        // Handle applied jobs
        if (appliedRes.status === 'fulfilled') {
          setAppliedJobs(
            Array.isArray(appliedRes.value.data.data)
              ? appliedRes.value.data.data
              : []
          );
        } else {
          console.error("Applied jobs fetch error:", appliedRes.reason);
          setAppliedJobs([]);
        }

      } catch (error) {
        console.error("Dashboard Error:", error);
        setError("Failed to load dashboard data");
        setMatchedJobs([]);
        setAppliedJobs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <>
        <CandidateNavbar />
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-xl">Loading dashboard...</div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <CandidateNavbar />
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-red-500 text-center">
            <p className="text-xl mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition"
            >
              Retry
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <CandidateNavbar />

      <div className="bg-gray-100 min-h-[calc(100vh-64px)] p-6">
        <h2 className="text-2xl font-bold mb-6">
          Welcome
          {candidate ? `, ${candidate.personalInfo?.name}` : ""}
        </h2>

        {/* STATS */}
        <div className="grid md:grid-cols-6 gap-6 mb-8">
          <StatCard
            title="Profile Status"
            value={candidate?.profileCompleted ? "Completed" : "Incomplete"}
          />
          <StatCard
            title="Experience Level"
            value={candidate?.experienceLevel || "N/A"}
          />
          <StatCard
            title="Profile Score"
            value={candidate?.aiProfile?.profileScore || 0}
          />
          <StatCard
            title="Matched Jobs"
            value={matchedJobs.length}
          />
          <StatCard
            title="Applied Jobs"
            value={appliedJobs.length}
          />
          <StatCard
            title="Interview Ready"
            value="Practice Now"
          />
        </div>

        {/* QUICK INFO */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">
            Quick Overview
          </h3>

          <div className="grid md:grid-cols-2 gap-4 text-gray-700">
            <p>
              <b>Email:</b>{" "}
              {candidate?.personalInfo?.email || "N/A"}
            </p>
            <p>
              <b>Phone:</b>{" "}
              {candidate?.personalInfo?.phone || "N/A"}
            </p>
            <p>
              <b>Location:</b>{" "}
              {candidate?.personalInfo?.location || "N/A"}
            </p>
            <p>
              <b>Preferred Domains:</b>{" "}
              {candidate?.preferences?.domains?.length > 0
                ? candidate.preferences.domains.join(", ")
                : "N/A"}
            </p>
          </div>
        </div>

        {/* INTERVIEW PRACTICE SECTION */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl shadow p-6 mb-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                🎤 AI Interview Practice
              </h3>
              <p className="text-gray-600 mb-4">
                Practice real interview questions with our AI interviewer. Get instant feedback and improve your interview skills.
              </p>
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full">Voice Recognition</span>
                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full">Instant Feedback</span>
                <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full">Multiple Topics</span>
              </div>
            </div>
            <button
              onClick={() => navigate("/interview")}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition text-lg font-medium shadow-lg hover:shadow-xl"
            >
              Start Practice
            </button>
          </div>
        </div>

        {/* QUICK INTERVIEW PRACTICE */}
        <QuickInterviewPractice />

        {/* ACTION BUTTONS */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <button
            onClick={() => navigate("/candidate/all-jobs")}
            className="bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition text-lg font-medium"
          >
            Browse All Jobs
          </button>
          <button
            onClick={() => navigate("/candidate/profile")}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition text-lg font-medium"
          >
            Update Profile
          </button>
          <button
            onClick={() => navigate("/interview")}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition text-lg font-medium flex items-center justify-center"
          >
            🎤 Practice Interview
          </button>
        </div>

        {/* MATCHED JOBS PREVIEW */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">
              Recommended Jobs ({matchedJobs.length})
            </h3>
            {matchedJobs.length > 0 && (
              <button
                onClick={() => navigate("/candidate/all-jobs")}
                className="text-black hover:underline"
              >
                View All
              </button>
            )}
          </div>

          {matchedJobs.length > 0 ? (
            <div className="space-y-3">
              {matchedJobs.slice(0, 3).map((job) => (
                <div
                  key={job._id}
                  className="border-b pb-3 last:border-b-0 cursor-pointer hover:bg-gray-50 p-3 rounded"
                  onClick={() => navigate("/candidate/all-jobs")}
                >
                  <p className="font-medium">
                    {job.title}
                  </p>
                  <p className="text-sm text-gray-600">
                    {job.companyId?.companyName || job.companyId?.personalInfo?.name} • {job.location}
                  </p>
                  <p className="text-sm text-gray-500">
                    ₹{job.stipend} • {job.internshipType}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">
              No recommended jobs available. Complete your profile to get better matches.
            </p>
          )}
        </div>

        {/* APPLIED JOBS */}
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">
              Applied Jobs ({appliedJobs.length})
            </h3>
            {appliedJobs.length > 5 && (
              <button
                onClick={() => navigate("/candidate/applications")}
                className="text-black hover:underline"
              >
                View All
              </button>
            )}
          </div>

          {appliedJobs.length > 0 ? (
            <ul className="space-y-2">
              {appliedJobs.slice(0, 5).map((app) => (
                <li
                  key={app._id}
                  className="border-b pb-2 last:border-b-0"
                >
                  <p className="font-medium">
                    {app.internshipId?.title}
                  </p>
                  <p className="text-sm text-gray-600">
                    {app.companyId?.companyName || app.companyId?.personalInfo?.name} — Applied on{" "}
                    {app.appliedAt
                      ? new Date(app.appliedAt).toLocaleDateString()
                      : ""}
                  </p>
                  <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                    app.status === 'applied' ? 'bg-blue-100 text-blue-800' :
                    app.status === 'shortlisted' ? 'bg-yellow-100 text-yellow-800' :
                    app.status === 'selected' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {app.status || 'applied'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">
              No applied jobs yet. Start browsing and applying to internships!
            </p>
          )}
        </div>
      </div>
    </>
  );
};

export default DashboardCandidate;
