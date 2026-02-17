import Company from "../../database/models/company.js";
import Internship from "../../database/models/internshipprofile.js";

export const getjobsbycompany = async (req, res) => {
  try {
    const companyId = req.user.id; // from JWT

    // Check if company exists
    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found"
      });
    }

    // Fetch internships directly using companyId
    const internships = await Internship.find({ companyId })
      .sort({ createdAt: -1 })
      .populate("companyId", "companyName email");
    res.status(200).json({
      success: true,
      count: internships.length,
      data: internships
    });

  } catch (error) {
    console.error("Error fetching company jobs:", error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};
