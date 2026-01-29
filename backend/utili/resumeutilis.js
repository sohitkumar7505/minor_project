import fs from "fs";
import axios from "axios";
import { extractRawText, parseResumeText } from "./aiprocessor.js";

export const processResume = async (filePath, mimeType) => {
  const buffer = fs.readFileSync(filePath);

  const rawText = await extractRawText(buffer, mimeType);
  if (!rawText) throw new Error("Text extraction failed");

  const parsedData = parseResumeText(rawText);

  const pythonServerUrl = "http://127.0.0.1:8000/embed";
  const response = await axios.post(pythonServerUrl, { text: rawText });

  return {
    rawText,
    parsedData,
    aiData: response.data
  };
};
