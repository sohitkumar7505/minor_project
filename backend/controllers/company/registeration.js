import Company from "../../database/models/company.js";
import bcrypt from "bcryptjs";
  export const Registeration=async (req, res) => {
  try {
    const {
      companyName,
      email,
      website,
      location,
      industry,
      description,
        password,
    } = req.body;

    // Basic validation
    if (!companyName || !email) {
      return res.status(400).json({ message: "Company name and email required" });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    // Check existing company
    const existingCompany = await Company.findOne({ email });
    if (existingCompany) {
      return res.status(409).json({ message: "Company already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const company = await Company.create({
      companyName,
      email,
      website,
      location,
      industry,
      description,
      password: hashedPassword,
    });

    res.status(201).json({
      message: "Company registered successfully",
      company,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }};