import { Link } from "react-router-dom";

const Sidebar = () => {
  return (
    <aside className="w-64 bg-gray-900 text-white min-h-screen p-6">
      <h2 className="text-xl font-semibold mb-8">Company Panel</h2>

      <nav className="space-y-4">
        <Link to="/company/dashboard" className="block hover:text-gray-300">
          📊 Dashboard
        </Link>
        <Link to="/company/create-job" className="block hover:text-gray-300">
          ➕ Create Internship
        </Link>
        <Link to="/company/jobs" className="block hover:text-gray-300">
          📋 Posted Internships
        </Link>
      </nav>
    </aside>
  );
};

export default Sidebar;
