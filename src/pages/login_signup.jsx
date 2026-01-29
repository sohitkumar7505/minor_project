import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

const Login = () => {
  const navigate = useNavigate();

  const [role, setRole] = useState("candidate");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const url =
        role === "candidate"
          ? "http://localhost:3000/api/candidate/login"
          : "http://localhost:3000/api/company/login";

      await axios.post(
        url,
        { email, password },
        { withCredentials: true }
      );

      navigate(
        role === "candidate"
          ? "/candidate/dashboard"
          : "/company/dashboard"
      );
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-center mb-6">
          {role === "candidate" ? "Candidate Login" : "Company Login"}
        </h2>

        {/* Role Switch */}
        <div className="flex mb-6 rounded-lg overflow-hidden border">
          <button
            type="button"
            onClick={() => setRole("candidate")}
            className={`w-1/2 py-2 font-medium transition ${
              role === "candidate"
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            Candidate
          </button>
          <button
            type="button"
            onClick={() => setRole("company")}
            className={`w-1/2 py-2 font-medium transition ${
              role === "company"
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            Company
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {/* Email */}
          <input
            type="email"
            placeholder="Email address"
            value={email}
            required
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
          />

          {/* Password */}
          <input
            type="password"
            placeholder="Password"
            value={password}
            required
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
          />

          {/* Error */}
          {error && (
            <p className="text-sm text-red-500 text-center">{error}</p>
          )}

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-2 rounded-lg font-semibold hover:bg-gray-800 transition disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Register Links */}
        <div className="flex justify-between mt-6 text-sm">
          <Link
            to="/candidate/resume-upload"
            className="text-black hover:underline"
          >
            Register as Candidate
          </Link>
          <Link
            to="/company/register"
            className="text-black hover:underline"
          >
            Register as Company
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
