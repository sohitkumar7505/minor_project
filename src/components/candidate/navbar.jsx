import { Link } from "react-router-dom";

const CandidateNavbar = () => {
  return (
    <nav className="bg-black text-white px-6 py-4 flex justify-between items-center">
      <h1 className="text-xl font-bold">Candidate Portal</h1>

      <div className="space-x-6">
        <Link to="/candidate/dashboard" className="hover:underline">
          Dashboard
        </Link>
        <Link to="/candidate/profile" className="hover:underline">
          Profile
        </Link>
      </div>
    </nav>
  );
};

export default CandidateNavbar;
