import { Link } from "react-router-dom";

const CompanyNavbar = () => {
  return (
    <nav className="bg-black text-white px-6 py-4 flex justify-between items-center">
      
<Link to="/company/dashboard" className="hover:underline">
        <h1 className="text-xl font-bold">Company Dashboard</h1>
      </Link>

      <div className="space-x-6">
        <Link to="/company/profile" className="hover:underline">
          Profile
        </Link>
        <Link to="/company/create-job" className="hover:underline">
          Create Internship
        </Link>
        <Link to="/company/jobs" className="hover:underline">
          Posted Internships
        </Link>
      </div>
    </nav>
  );
};

export default CompanyNavbar;
