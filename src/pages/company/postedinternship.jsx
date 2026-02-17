import { useEffect, useState } from "react";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";

const PostedInternships = () => {
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await axios.get(
          "http://localhost:3000/api/company/jobs",
          { withCredentials: true }
        );

        console.log("Jobs data:", res.data);

        // 🔥 IMPORTANT FIX
        setJobs(Array.isArray(res.data.data) ? res.data.data : []);
      } catch (error) {
        console.error("Error fetching jobs:", error);
        setJobs([]);
      }
    };

    fetchJobs();
  }, []);

  return (
    <>
      <CompanyNavbar />

      <div className="max-w-5xl mx-auto mt-10">
        <h2 className="text-2xl font-bold mb-6">
          Posted Internships
        </h2>

        {jobs.length === 0 ? (
          <p>No internships posted yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {jobs.map((job) => (
              <div
                key={job._id}
                className="bg-white p-6 rounded-xl shadow space-y-2"
              >
                <h3 className="text-xl font-semibold">
                  {job.title}
                </h3>

                <p>📍 {job.location}</p>
                <p>💰 ₹{job.stipend}</p>
                <p>🏷 {job.internshipType}</p>

                {job.durationMonths && (
                  <p>⏱ {job.durationMonths} months</p>
                )}

                {job.description && (
                  <p className="text-sm text-gray-600 mt-2">
                    {job.description}
                  </p>
                )}

                <p className="text-xs text-gray-500 mt-2">
                  Created:{" "}
                  {job.createdAt
                    ? new Date(job.createdAt).toLocaleDateString()
                    : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default PostedInternships;
