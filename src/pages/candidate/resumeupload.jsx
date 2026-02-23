import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const ResumeUpload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const uploadResume = async () => {
    if (!file) return;

    setLoading(true);
    const formData = new FormData();
    formData.append("resume", file);

    try {
      const res = await axios.post(
        "http://localhost:3000/api/candidate/resume/upload",
        formData
      );

      navigate("/candidate/register", {
        
        state: { 
          // candidateId: res.data.candidateId 
          response: res.data
        },
      });
    } catch (err) {
      alert(err.response?.data?.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const skipResume = async () => {
    // OPTIONAL but REQUIRED by your backend
    const res = await axios.post(
      "http://localhost:3000/api/candidate/create-empty"
    );

    navigate("/candidate/register", {
      state: { candidateId: res.data.candidateId },
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-xl shadow w-full max-w-md text-center">
        <h2 className="text-2xl font-bold mb-6 ">Upload Your Resume</h2>

        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setFile(e.target.files[0])}
          className="w-full mb-4"
        />

        <button
          onClick={uploadResume}
          disabled={!file || loading}
          className="w-full bg-black text-white py-2 rounded-lg mb-3 disabled:opacity-50"
        >
          {loading ? "Uploading..." : "Upload Resume"}
        </button>
     

        <button
          onClick={skipResume}
          className="w-full border border-black py-2 rounded-lg"
        >
          Skip for Now
        </button>
      </div>
    </div>
  );
};

export default ResumeUpload;
