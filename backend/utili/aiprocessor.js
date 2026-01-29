import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export async function extractRawText(buffer, mimeType) {
  // ---- PDF ----
  if (mimeType === "application/pdf") {
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();
    return result.text;
  }

  // ---- DOCX ----
  if (
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/msword"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error("Unsupported file type");
}
export function parseResumeText(rawText) {
  const lines = rawText.split("\n").map((line) => line.trim());
  const personalInfo = {};
  const skills = [];
  const professional = { experienceLevel: "Beginner" };

  lines.forEach((line) => {
    if (line.toLowerCase().includes("email:")) {
      personalInfo.email = line.split("Email:")[1].trim();
    } else if (line.toLowerCase().includes("phone:")) {
      personalInfo.phone = line.split("Phone:")[1].trim();
    } else if (line.toLowerCase().includes("skills:")) {
      const skillsLine = line.split("Skills:")[1];
      skills.push(...skillsLine.split(",").map((skill) => skill.trim()));
    } else if (line.toLowerCase().includes("experience level:")) {
      professional.experienceLevel = line
        .split("Experience Level:")[1]
        .trim();
    }
  });

  return {
    personalInfo,
    skills,
    professional
  };
}   
