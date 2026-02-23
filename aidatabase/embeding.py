# import os
# import json
# from fastapi import FastAPI, HTTPException
# from pydantic import BaseModel, Field
# from google import genai
# from dotenv import load_dotenv
# from typing import List

# # -----------------------------
# # Load Environment
# # -----------------------------
# load_dotenv()

# API_KEY = os.getenv("GENAI_API_KEY")
# if not API_KEY:
#     raise RuntimeError("GENAI_API_KEY not set in .env file")

# # -----------------------------
# # Initialize Gemini Client
# # -----------------------------
# client = genai.Client(api_key=API_KEY)

# app = FastAPI(title="Resume Parser API")


# # -----------------------------
# # Response Schema (Strong Validation)
# # -----------------------------
# class PersonalInfo(BaseModel):
#     name: str = ""
#     email: str = ""
#     phone: str = ""
#     location: str = ""


# class Skills(BaseModel):
#     technical: List[str] = []
#     soft: List[str] = []


# class Professional(BaseModel):
#     experienceLevel: str = Field(
#         default="Fresher",
#         pattern="^(Fresher|Intermediate|Advanced)$"
#     )


# class ResumeResponse(BaseModel):
#     personalInfo: PersonalInfo
#     skills: Skills
#     professional: Professional


# # -----------------------------
# # Request Model
# # -----------------------------
# class ResumeRequest(BaseModel):
#     text: str


# # -----------------------------
# # Resume Parsing Endpoint
# # -----------------------------
# @app.post("/parse-resume", response_model=ResumeResponse)
# async def parse_resume(req: ResumeRequest):

#     if not req.text or not req.text.strip():
#         raise HTTPException(status_code=400, detail="Text cannot be empty")

#     prompt = f"""
# You are a resume parsing AI.

# Extract structured information from the resume.

# Return STRICT JSON only.

# Schema:
# {{
#   "personalInfo": {{
#     "name": "",
#     "email": "",
#     "phone": "",
#     "location": ""
#   }},
#   "skills": {{
#     "technical": [],
#     "soft": []
#   }},
#   "professional": {{
#     "experienceLevel": "Fresher | Intermediate | Advanced"
#   }}
# }}

# Resume:
# {req.text[:10000]}
# """

#     try:
#         response = client.models.generate_content(
#             model="gemini-1.5-flash",
#             contents=prompt,
#             config={
#                 "response_mime_type": "application/json"
#             }
#         )

#         # Safer way to get text
#         if not response.text:
#             raise HTTPException(status_code=500, detail="Empty response from model")

#         structured_data = json.loads(response.text)

#         return structured_data

#     except json.JSONDecodeError:
#         raise HTTPException(
#             status_code=500,
#             detail="Model did not return valid JSON"
#         )

#     except Exception as e:
#         raise HTTPException(
#             status_code=500,
#             detail=f"Gemini API Error: {str(e)}"
#         )


# # -----------------------------
# # Health Check
# # -----------------------------
# @app.get("/")
# def home():
#     return {"status": "running"}