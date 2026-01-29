import Company from "../../database/models/company.js";
export const getjobsbycompany = async (req, res) => {
  try {
    const companyId = req.user.id; // extracted from JWT

    const company = await Company.findById(companyId)
      .select("-password"); // never expose password

    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    res.status(200).json(company.postedInternships);

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};