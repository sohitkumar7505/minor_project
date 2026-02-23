import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

const CandidateRegister = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const candidateId = state?.candidateId;
  const parsedData = state?.response?.parsedData;

  const [form, setForm] = useState({
    name: parsedData?.personalInfo?.name || "",
    email: parsedData?.personalInfo?.email || "",
    phone: parsedData?.personalInfo?.phone || "",
    location: parsedData?.personalInfo?.location || "",
    technicalSkills: parsedData?.skills?.technical?.join(", ") || "",
    softSkills: parsedData?.skills?.soft?.join(", ") || "",
    experienceLevel: parsedData?.experienceLevel || "",
    domains: "",
    internshipType: "",
    password: "",
    passwordConfirm: "",
  });

  const [passwordError, setPasswordError] = useState("");

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submitForm = async (e) => {
    e.preventDefault();

    // Validate passwords
    if (form.password !== form.passwordConfirm) {
      setPasswordError("Passwords do not match");
      return;
    }

    if (form.password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }

    setPasswordError("");

    const finalCandidateId = candidateId || state?.response?.candidateId;

    try {
      await axios.post("http://localhost:3000/api/candidate/register", {
        candidateId: finalCandidateId,
        name: form.name,
        email: form.email,
        phone: form.phone,
        location: form.location,
        technicalSkills: form.technicalSkills.split(",").filter(s => s.trim()),
        softSkills: form.softSkills.split(",").filter(s => s.trim()),
        domains: form.domains.split(",").filter(s => s.trim()),
        internshipType: form.internshipType.split(",").filter(s => s.trim()),
        password: form.password,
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
        ].map((field) => (
          <input
            key={field}
            name={field}
            placeholder={field.toUpperCase()}
            type="text"
            value={form[field]}
            onChange={handleChange}
            className="w-full border px-4 py-2 rounded-lg"
            required
          />
        ))}

        <input
          name="technicalSkills"
          placeholder="Technical Skills (comma separated)"
          value={form.technicalSkills}
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        <input
          name="softSkills"
          placeholder="Soft Skills (comma separated)"
          value={form.softSkills}
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        <input
          name="domains"
          placeholder="Domains (comma separated)"
          value={form.domains}
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        <input
          name="internshipType"
          placeholder="Internship Type (Remote, Onsite)"
          value={form.internshipType}
          onChange={handleChange}
          className="w-full border px-4 py-2 rounded-lg"
        />

        {/* Password Section */}
        <div className="border-t pt-6 mt-6">
          <h3 className="text-lg font-semibold mb-4">Set Your Password</h3>
          
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="w-full border px-4 py-2 rounded-lg mb-3"
            required
          />

          <input
            type="password"
            name="passwordConfirm"
            placeholder="Confirm Password"
            value={form.passwordConfirm}
            onChange={handleChange}
            className="w-full border px-4 py-2 rounded-lg mb-2"
            required
          />

          {passwordError && (
            <p className="text-red-500 text-sm mb-3">{passwordError}</p>
          )}
          
          <p className="text-xs text-gray-600 mb-4">
            Password must be at least 6 characters long
          </p>
        </div>

        <button className="w-full bg-black text-white py-2 rounded-lg">
          Complete Registration
        </button>
      </form>
    </div>
  );
};

export default CandidateRegister;
