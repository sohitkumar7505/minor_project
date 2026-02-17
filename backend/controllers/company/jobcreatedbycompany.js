import Company from "../../database/models/company.js";
import internships from "../../database/models/internshipprofile.js";
export const jobcreatedbycompany = async (req, res) => {
  try {

    const { title, location, stipend, category } = req.body;

    const companyId = req.user.id; // extracted from JWT

    const company = await Company.findById(companyId)
      .select("-password"); // never expose password

    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    const newInternship = await internships.create({
      companyId: companyId,
      title,
      location,
      stipend,
      internshipType: category,
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Set deadline to 30 days from now
    });

    company.postedInternships.push(newInternship._id);
    await company.save();
    res.status(201).json({
      message: "Internship created successfully",
      internship: newInternship,
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};