import React, { useState } from "react";
import axios from "axios";

const RegisterCandidate = () => {
  const [resumeFile, setResumeFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    technicalSkills: [],
    softSkills: [],
    experienceLevel: "Fresher",
    domains: [],
    internshipType: []
  });

  const [candidateId, setCandidateId] = useState(null);

  // ==========================
  // Resume Upload
  // ==========================
  const handleResumeUpload = async () => {
    if (!resumeFile) return alert("Please upload resume");

    const data = new FormData();
    data.append("resume", resumeFile);

    try {
      setLoading(true);
      const res = await axios.post(
        "http://localhost:3000/api/resume/upload",
        data
      );

      const parsed = res.data.parsedData;

      setFormData({
        name: parsed.personalInfo?.name || "",
        email: parsed.personalInfo?.email || "",
        phone: parsed.personalInfo?.phone || "",
        location: parsed.personalInfo?.location || "",
        technicalSkills: parsed.skills?.technical || [],
        softSkills: parsed.skills?.soft || [],
        experienceLevel: parsed.professional?.experienceLevel || "Fresher",
        domains: parsed.professional?.preferredDomains || [],
        internshipType: []
      });

      setCandidateId(res.data.candidateId);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      alert("Resume parsing failed");
    }
  };

  // ==========================
  // Submit Profile
  // ==========================
  const handleSubmit = async () => {
    try {
      await axios.post("http://localhost:3000/api/candidate/register", {
        candidateId,
        ...formData
      });
      alert("Candidate registered successfully!");
    } catch (err) {
      alert("Registration failed");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-white rounded-xl shadow-lg p-8 space-y-6">
        <h2 className="text-2xl font-bold text-center text-gray-800">
          Candidate Registration
        </h2>

        {/* Resume Upload */}
        <div className="space-y-3">
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => setResumeFile(e.target.files[0])}
            className="block w-full text-sm text-gray-600
              file:mr-4 file:py-2 file:px-4
              file:rounded-lg file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-50 file:text-blue-700
              hover:file:bg-blue-100"
          />

          <button
            onClick={handleResumeUpload}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
          >
            {loading ? "Parsing Resume..." : "Upload Resume"}
          </button>
        </div>

        <hr />

        {/* Form Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            className="input"
            placeholder="Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <input
            className="input"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />

          <input
            className="input"
            placeholder="Phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />

          <input
            className="input"
            placeholder="Location"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          />
        </div>

        <div>
          <label className="label">Technical Skills</label>
          <input
            className="input"
            value={formData.technicalSkills.join(", ")}
            onChange={(e) =>
              setFormData({
                ...formData,
                technicalSkills: e.target.value.split(",").map(s => s.trim())
              })
            }
          />
        </div>

        <div>
          <label className="label">Soft Skills</label>
          <input
            className="input"
            value={formData.softSkills.join(", ")}
            onChange={(e) =>
              setFormData({
                ...formData,
                softSkills: e.target.value.split(",").map(s => s.trim())
              })
            }
          />
        </div>

        <div>
          <label className="label">Experience Level</label>
          <select
            className="input"
            value={formData.experienceLevel}
            onChange={(e) =>
              setFormData({ ...formData, experienceLevel: e.target.value })
            }
          >
            <option>Fresher</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </div>

        <div>
          <label className="label">Preferred Domains</label>
          <input
            className="input"
            placeholder="Web, AI, Cybersecurity"
            value={formData.domains.join(", ")}
            onChange={(e) =>
              setFormData({
                ...formData,
                domains: e.target.value.split(",").map(s => s.trim())
              })
            }
          />
        </div>

        <div>
          <label className="label">Internship Type</label>
          <input
            className="input"
            placeholder="Remote, Onsite, Hybrid"
            value={formData.internshipType.join(", ")}
            onChange={(e) =>
              setFormData({
                ...formData,
                internshipType: e.target.value.split(",").map(s => s.trim())
              })
            }
          />
        </div>

        <button
          onClick={handleSubmit}
          className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition"
        >
          Submit Profile
        </button>
      </div>
    </div>
  );
};

export default RegisterCandidate;
