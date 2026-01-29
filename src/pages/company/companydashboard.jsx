import { useEffect, useState } from "react";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";
import Sidebar from "../../components/company/sidebar";
import StatCard from "../../components/company/starcard";

const DashboardCompany = () => {
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    axios
      .get("http://localhost:3000/api/company/profile", {
        withCredentials: true,
      })
      .then((res) => setCompany(res.data));

    axios
      .get("http://localhost:3000/api/company/jobs", {
        withCredentials: true,
      })
      .then((res) => setJobs(res.data));
  }, []);

  return (
    <>
      {/* TOP NAVBAR */}
      <CompanyNavbar />

      <div className="flex bg-gray-100 min-h-[calc(100vh-64px)]">
        {/* SIDEBAR */}
        <Sidebar />

        {/* MAIN CONTENT */}
        <main className="flex-1 p-6 space-y-6">
          <h2 className="text-2xl font-bold">
            Welcome{company ? `, ${company.companyName}` : ""}
          </h2>

          {/* STATS */}
          <div className="grid md:grid-cols-3 gap-6">
            <StatCard title="Total Internships" value={jobs.length} />
            <StatCard title="Active Listings" value={jobs.length} />
            <StatCard title="Applicants" value="Coming Soon" />
          </div>

          {/* RECENT INTERNSHIPS */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="text-lg font-semibold mb-4">
              Recent Internships
            </h3>

            {jobs.length === 0 ? (
              <p className="text-gray-500">No internships posted yet.</p>
            ) : (
              <ul className="space-y-3">
                {jobs.slice(0, 5).map((job, index) => (
                  <li
                    key={index}
                    className="flex justify-between border-b pb-2"
                  >
                    <span>{job.title}</span>
                    <span className="text-gray-500">{job.location}</span>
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
