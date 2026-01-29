import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

const CandidateRegister = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const candidateId = state?.candidateId;

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    technicalSkills: "",
    softSkills: "",
    experienceLevel: "",
    domains: "",
    internshipType: "",
    password: "",
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submitForm = async (e) => {
    e.preventDefault();

    try {
      await axios.post("http://localhost:3000/api/candidate/register", {
        candidateId,
        ...form,
        technicalSkills: form.technicalSkills.split(","),
        softSkills: form.softSkills.split(","),
        domains: form.domains.split(","),
        internshipType: form.internshipType.split(","),
      });

      navigate("/candidate/dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center items-center">
      <form
        onSubmit={submitForm}
        className="bg-white p-8 rounded-xl shadow w-full max-w-lg space-y-4"
      >
        <h2 className="text-2xl font-bold text-center">
          Candidate Registration
        </h2>

        {[
          "name",
          "email",
          "phone",
          "location",
          "experienceLevel",
          "password",
        ].map((field) => (
          <input
            key={field}
            name={field}
            placeholder={field.toUpperCase()}
            type={field === "password" ? "password" : "text"}
            onChange={handleChange}
            className="w-full border px-4 py-2 rounded-lg"
            required
          />
        ))}

        <input
          name="technicalSkills"
          placeholder="Technical Skills (comma separated)"
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        <input
          name="softSkills"
          placeholder="Soft Skills (comma separated)"
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        <input
          name="domains"
          placeholder="Domains (comma separated)"
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        <input
          name="internshipType"
          placeholder="Internship Type (Remote, Onsite)"
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        <button className="w-full bg-black text-white py-2 rounded-lg">
          Complete Registration
        </button>
      </form>
    </div>
  );
};

export default CandidateRegister;
