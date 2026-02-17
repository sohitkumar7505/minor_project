import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";
import Sidebar from "../../components/company/sidebar";

const JobApplicants = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    fetchApplicants();
  }, [jobId]);

  const fetchApplicants = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `http://localhost:3000/api/company/jobs/${jobId}/applicants`,
        { withCredentials: true }
      );

      setJob(res.data.job);
      setApplicants(res.data.data);
    } catch (error) {
      console.error("Error fetching applicants:", error);
      if (error.response?.status === 404) {
        alert("Job not found or doesn't belong to your company");
        navigate("/company/dashboard");
      }
    } finally {
      setLoading(false);
    }
  };

  const updateApplicationStatus = async (applicationId, newStatus) => {
    setUpdating(applicationId);

    try {
      const res = await axios.put(
        `http://localhost:3000/api/company/jobs/${jobId}/applicants/${applicationId}/status`,
        { status: newStatus },
        { withCredentials: true }
      );

      // Update the local state
      setApplicants(prev =>
        prev.map(app =>
          app._id === applicationId ? res.data.data : app
        )
      );

      alert("Status updated successfully!");
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status");
    } finally {
      setUpdating(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'applied': return 'bg-blue-100 text-blue-800';
      case 'shortlisted': return 'bg-yellow-100 text-yellow-800';
      case 'interview': return 'bg-purple-100 text-purple-800';
      case 'selected': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <>
        <CompanyNavbar />
        <div className="flex bg-gray-100 min-h-[calc(100vh-64px)]">
          <Sidebar />
          <main className="flex-1 p-6">
            <div className="flex justify-center items-center min-h-[400px]">
              <div className="text-xl">Loading applicants...</div>
            </div>
          </main>
        </div>
      </>
    );
  }

  return (
    <>
      <CompanyNavbar />
      <div className="flex bg-gray-100 min-h-[calc(100vh-64px)]">
        <Sidebar />

        <main className="flex-1 p-6">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => navigate("/company/dashboard")}
              className="mb-4 text-blue-600 hover:text-blue-800 flex items-center"
            >
              ← Back to Dashboard
            </button>

            {job && (
              <div className="bg-white rounded-xl shadow p-6">
                <h2 className="text-2xl font-bold mb-2">{job.title}</h2>
                <div className="grid md:grid-cols-3 gap-4 text-gray-600">
                  <p>📍 {job.location}</p>
                  <p>💰 ₹{job.stipend}</p>
                  <p>👥 {applicants.length} applicants</p>
                </div>
              </div>
            )}
          </div>

          {/* Applicants List */}
          <div className="bg-white rounded-xl shadow">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">
                Applications ({applicants.length})
              </h3>
            </div>

            {applicants.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No applications received yet.
              </div>
            ) : (
              <div className="divide-y">
                {applicants.map((application) => (
                  <div key={application._id} className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        {/* Candidate Info */}
                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <h4 className="font-semibold text-lg">
                              {application.candidateId?.personalInfo?.name || "N/A"}
                            </h4>
                            <p className="text-gray-600">
                              📧 {application.candidateId?.personalInfo?.email || "N/A"}
                            </p>
                            <p className="text-gray-600">
                              📱 {application.candidateId?.personalInfo?.phone || "N/A"}
                            </p>
                            <p className="text-gray-600">
                              📍 {application.candidateId?.personalInfo?.location || "N/A"}
                            </p>
                          </div>

                          <div>
                            <p className="text-gray-600">
                              🎓 Experience: {application.candidateId?.experienceLevel || "N/A"}
                            </p>
                            <p className="text-gray-600">
                              📊 Profile Score: {application.candidateId?.aiProfile?.profileScore || "N/A"}
                            </p>
                            <p className="text-gray-600">
                              ✅ Profile Complete: {application.candidateId?.profileCompleted ? "Yes" : "No"}
                            </p>
                            <p className="text-gray-600">
                              📅 Applied: {new Date(application.appliedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        {/* Skills */}
                        {application.candidateId?.skills?.technical?.length > 0 && (
                          <div className="mb-4">
                            <h5 className="font-medium mb-2">Technical Skills:</h5>
                            <div className="flex flex-wrap gap-2">
                              {application.candidateId.skills.technical.map((skill, index) => (
                                <span
                                  key={index}
                                  className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Education */}
                        {application.candidateId?.education?.length > 0 && (
                          <div className="mb-4">
                            <h5 className="font-medium mb-2">Education:</h5>
                            <div className="space-y-1">
                              {application.candidateId.education.map((edu, index) => (
                                <p key={index} className="text-sm text-gray-600">
                                  {edu.degree} in {edu.branch} from {edu.institute}
                                  ({edu.startYear} - {edu.endYear || "Present"})
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* AI Score and Remarks */}
                        {(application.aiScore || application.aiRemarks) && (
                          <div className="mb-4 p-3 bg-gray-50 rounded">
                            <h5 className="font-medium mb-2">AI Analysis:</h5>
                            {application.aiScore && (
                              <p className="text-sm">Score: {application.aiScore}/100</p>
                            )}
                            {application.aiRemarks && (
                              <p className="text-sm text-gray-600">{application.aiRemarks}</p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Status and Actions */}
                      <div className="ml-6 flex flex-col items-end space-y-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(application.status || 'applied')}`}>
                          {application.status || 'applied'}
                        </span>

                        <div className="flex flex-col space-y-2">
                          {application.status !== 'shortlisted' && (
                            <button
                              onClick={() => updateApplicationStatus(application._id, 'shortlisted')}
                              disabled={updating === application._id}
                              className="px-3 py-1 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600 disabled:opacity-50"
                            >
                              {updating === application._id ? 'Updating...' : 'Shortlist'}
                            </button>
                          )}

                          {application.status !== 'interview' && (
                            <button
                              onClick={() => updateApplicationStatus(application._id, 'interview')}
                              disabled={updating === application._id}
                              className="px-3 py-1 bg-purple-500 text-white text-sm rounded hover:bg-purple-600 disabled:opacity-50"
                            >
                              {updating === application._id ? 'Updating...' : 'Interview'}
                            </button>
                          )}

                          {application.status !== 'selected' && (
                            <button
                              onClick={() => updateApplicationStatus(application._id, 'selected')}
                              disabled={updating === application._id}
                              className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 disabled:opacity-50"
                            >
                              {updating === application._id ? 'Updating...' : 'Select'}
                            </button>
                          )}

                          {application.status !== 'rejected' && (
                            <button
                              onClick={() => updateApplicationStatus(application._id, 'rejected')}
                              disabled={updating === application._id}
                              className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 disabled:opacity-50"
                            >
                              {updating === application._id ? 'Updating...' : 'Reject'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
};

export default JobApplicants;