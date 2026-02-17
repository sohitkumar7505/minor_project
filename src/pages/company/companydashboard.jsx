import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";
import Sidebar from "../../components/company/sidebar";
import StatCard from "../../components/company/starcard";

const DashboardCompany = () => {
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch company profile
        const profileRes = await axios.get(
          "http://localhost:3000/api/company/profile",
          { withCredentials: true }
        );

        setCompany(profileRes.data);

        // Fetch jobs
        const jobsRes = await axios.get(
          "http://localhost:3000/api/company/jobs",
          { withCredentials: true }
        );

        console.log("Dashboard Jobs:", jobsRes.data);

        // ✅ Correct extraction from backend response
        setJobs(
          Array.isArray(jobsRes.data.data)
            ? jobsRes.data.data
            : []
        );

      } catch (error) {
        console.error("Dashboard Error:", error);
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <>
      <CompanyNavbar />

      <div className="flex bg-gray-100 min-h-[calc(100vh-64px)]">
        <Sidebar />

        <main className="flex-1 p-6 space-y-6">
          <h2 className="text-2xl font-bold">
            Welcome{company ? `, ${company.companyName}` : ""}
          </h2>

          {/* Stats Section */}
          <div className="grid md:grid-cols-3 gap-6">
            <StatCard title="Total Internships" value={jobs.length} />
            <StatCard title="Active Listings" value={jobs.length} />
            <StatCard title="Applicants" value="Coming Soon" />
          </div>

          {/* Recent Internships */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="text-lg font-semibold mb-4">
              Recent Internships
            </h3>

            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : jobs.length === 0 ? (
              <p className="text-gray-500">
                No internships posted yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {jobs.slice(0, 5).map((job) => (
                  <li
                    key={job._id}
                    className="border-b pb-4"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-lg">
                          {job.title}
                        </h4>

                        <p className="text-gray-600">
                          📍 {job.location}
                        </p>

                        <p className="text-gray-600">
                          💰 ₹{job.stipend}
                        </p>

                        <p className="text-gray-600">
                          🏷 {job.internshipType}
                        </p>

                        {job.durationMonths && (
                          <p className="text-gray-600">
                            ⏱ {job.durationMonths} months
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end space-y-2">
                        <span className="text-sm text-gray-500">
                          {job.createdAt
                            ? new Date(job.createdAt).toLocaleDateString()
                            : ""}
                        </span>

                        <button
                          onClick={() => navigate(`/company/jobs/${job._id}/applicants`)}
                          className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition"
                        >
                          View Applicants
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </main>
      </div>
    </>
  );
};

export default DashboardCompany;
