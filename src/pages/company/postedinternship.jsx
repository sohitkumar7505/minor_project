import { useEffect, useState } from "react";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar"; 

const PostedInternships = () => {
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    axios
      .get("http://localhost:3000/api/company/jobs", {
        withCredentials: true,
      })
      .then((res) => setJobs(res.data))
      .catch(console.error);
  }, []);

  return (
    <>
      <CompanyNavbar />

      <div className="max-w-5xl mx-auto mt-10">
        <h2 className="text-2xl font-bold mb-6">Posted Internships</h2>

        {jobs.length === 0 ? (
          <p>No internships posted yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {jobs.map((job, i) => (
              <div
                key={i}
                className="bg-white p-6 rounded-xl shadow space-y-2"
              >
                <h3 className="text-xl font-semibold">{job.title}</h3>
                <p>📍 {job.location}</p>
                <p>💰 {job.stipend}</p>
                <p>🏷 {job.category}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default PostedInternships;
