import { useEffect, useState } from "react";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar"; 
const CompanyProfile = () => {
  const [company, setCompany] = useState(null);

  useEffect(() => {
    axios
      .get("http://localhost:3000/api/company/profile", {
        withCredentials: true,
      })
      .then((res) => setCompany(res.data))
      .catch(console.error);
  }, []);

  if (!company) {
    return <p className="text-center mt-10">Loading...</p>;
  }

  return (
    <>
      <CompanyNavbar />

      <div className="max-w-4xl mx-auto mt-10 bg-white p-8 rounded-xl shadow">
        <h2 className="text-2xl font-bold mb-6">Company Profile</h2>

        <div className="space-y-3 text-gray-700">
          <p><b>Name:</b> {company.companyName}</p>
          <p><b>Email:</b> {company.email}</p>
          <p><b>Website:</b> {company.website || "N/A"}</p>
          <p><b>Location:</b> {company.location || "N/A"}</p>
          <p><b>Industry:</b> {company.industry || "N/A"}</p>
          <p><b>Description:</b> {company.description || "N/A"}</p>
        </div>
      </div>
    </>
  );
};

export default CompanyProfile;
