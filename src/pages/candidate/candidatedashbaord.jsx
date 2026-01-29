import { useEffect, useState } from "react";
import axios from "axios";
import CandidateNavbar from "../../components/candidate/navbar";
import StatCard from "../../components/candidate/statecard";


const DashboardCandidate = () => {
  const [candidate, setCandidate] = useState(null);

  useEffect(() => {
    axios
      .get("http://localhost:3000/api/candidate/profile", {
        withCredentials: true,
      })
      .then((res) => setCandidate(res.data))
      .catch(console.error);
  }, []);

  return (
    <>
      <CandidateNavbar />

      <div className="bg-gray-100 min-h-[calc(100vh-64px)] p-6">
        <h2 className="text-2xl font-bold mb-6">
          Welcome{candidate ? `, ${candidate.personalInfo?.name}` : ""}
        </h2>

        {/* STATS */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <StatCard title="Profile Status" value={candidate?.profileCompleted ? "Completed" : "Incomplete"} />
          <StatCard title="Experience Level" value={candidate?.experienceLevel || "N/A"} />
          <StatCard title="Profile Score" value={candidate?.aiProfile?.profileScore || 0} />
        </div>

        {/* QUICK INFO */}
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Quick Overview</h3>

          <div className="grid md:grid-cols-2 gap-4 text-gray-700">
            <p><b>Email:</b> {candidate?.personalInfo?.email || "N/A"}</p>
            <p><b>Phone:</b> {candidate?.personalInfo?.phone || "N/A"}</p>
            <p><b>Location:</b> {candidate?.personalInfo?.location || "N/A"}</p>
            <p><b>Preferred Domains:</b> {candidate?.preferences?.domains?.join(", ") || "N/A"}</p>
          </div>
        </div>
      </div>
    </>
  );
};

export default DashboardCandidate;
