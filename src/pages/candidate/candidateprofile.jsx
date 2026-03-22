import { useEffect, useState } from "react";
import axios from "axios";
import CandidateNavbar from "../../components/candidate/navbar";
import { API_BASE_URL } from "../../constants/api";

const Profile = () => {
  const [candidate, setCandidate] = useState(null);

  useEffect(() => {
    axios
      .get("/api/candidate/profile", {
        withCredentials: true,
      })
      .then((res) => setCandidate(res.data))
      .catch(console.error);
  }, []);

  if (!candidate) {
    return <p className="text-center mt-10">Loading...</p>;
  }

  return (
    <>
      <CandidateNavbar />

      <div className="bg-gray-100 min-h-[calc(100vh-64px)] p-6">
        <div className="max-w-4xl mx-auto bg-white rounded-xl shadow p-8 space-y-6">
          <h2 className="text-2xl font-bold">My Profile</h2>

          {/* PERSONAL INFO */}
          <section>
            <h3 className="font-semibold mb-2">Personal Information</h3>
            <p><b>Name:</b> {candidate.personalInfo?.name}</p>
            <p><b>Email:</b> {candidate.personalInfo?.email}</p>
            <p><b>Phone:</b> {candidate.personalInfo?.phone}</p>
            <p><b>Location:</b> {candidate.personalInfo?.location}</p>
          </section>

          {/* SKILLS */}
          <section>
            <h3 className="font-semibold mb-2">Skills</h3>
            <p><b>Technical:</b> {candidate.skills?.technical?.join(", ") || "N/A"}</p>
            <p><b>Soft:</b> {candidate.skills?.soft?.join(", ") || "N/A"}</p>
          </section>

          {/* EXPERIENCE */}
          <section>
            <h3 className="font-semibold mb-2">Experience</h3>
            <p>{candidate.experienceLevel || "N/A"}</p>
          </section>

          {/* PREFERENCES */}
          <section>
            <h3 className="font-semibold mb-2">Preferences</h3>
            <p><b>Domains:</b> {candidate.preferences?.domains?.join(", ") || "N/A"}</p>
            <p><b>Internship Type:</b> {candidate.preferences?.internshipType?.join(", ") || "N/A"}</p>
          </section>

          {/* RESUME */}
          <section>
            <h3 className="font-semibold mb-2">Resume</h3>
            {candidate.resume?.resumeUrl ? (
              <a
                href={`${API_BASE_URL}/${candidate.resume.resumeUrl}`}
                className="text-black underline"
                target="_blank"
                rel="noreferrer"
              >
                View Resume
              </a>
            ) : (
              <p>No resume uploaded</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
};

export default Profile;
