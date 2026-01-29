import { useState } from "react";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar"; 

const CreateInternship = () => {
  const [form, setForm] = useState({
    title: "",
    location: "",
    stipend: "",
    category: "",
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();

    await axios.post(
      "http://localhost:3000/api/company/jobs/create",
      form,
      { withCredentials: true }
    );

    alert("Internship created successfully");
    setForm({ title: "", location: "", stipend: "", category: "" });
  };

  return (
    <>
      <CompanyNavbar />

      <div className="max-w-xl mx-auto mt-10 bg-white p-8 rounded-xl shadow">
        <h2 className="text-2xl font-bold mb-6">Create Internship</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {["title", "location", "stipend", "category"].map((field) => (
            <input
              key={field}
              name={field}
              placeholder={field.toUpperCase()}
              value={form[field]}
              onChange={handleChange}
              required
              className="w-full border px-4 py-2 rounded-lg"
            />
          ))}

          <button className="w-full bg-black text-white py-2 rounded-lg">
            Create
          </button>
        </form>
      </div>
    </>
  );
};

export default CreateInternship;
