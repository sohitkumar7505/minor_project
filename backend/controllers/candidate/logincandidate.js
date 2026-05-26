import jwt from "jsonwebtoken";
import Candidate from '../../database/models/candidate.js';
import bcrypt from "bcryptjs";

export const loginCandidate = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    // 1. Find candidate by email
    const candidate = await Candidate.findOne({ "personalInfo.email": email });
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    // 2. Check password (compare plain text password with stored hash)
    const isMatch = await bcrypt.compare(password, candidate.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 3. Generate JWT
    const token = jwt.sign(
      { id: candidate._id, email: candidate.personalInfo.email, role: "candidate" },
      process.env.JWT_SECRET || "dev_jwt_secret",
      { expiresIn: "7d" }
    );

    res.cookie("token", token, {
      httpOnly: true, // JS cannot access
      secure: process.env.NODE_ENV === "production", // HTTPS only in prod
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json({
      message: "Login successful",
      token,
      candidateId: candidate._id,
    });
  } catch (error) {
    console.error("candidate login error:", error);
    return res.status(500).json({
      message: "Server error during candidate login",
      error: error.message,
    });
  }
};