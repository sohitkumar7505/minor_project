import os
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from google import genai

from dotenv import load_dotenv

load_dotenv()

# -------------------------------------------------
# Load API key
# -------------------------------------------------
API_KEY = os.getenv("GENAI_API_KEY")
if not API_KEY:
    raise RuntimeError("GENAI_API_KEY not set")

client = genai.Client(api_key=API_KEY)

# -------------------------------------------------
# FastAPI app
# -------------------------------------------------
app = FastAPI(title="Text Embedding API")

# -------------------------------------------------
# Request schema
# -------------------------------------------------
class TextRequest(BaseModel):
    text: str

# -------------------------------------------------
# Embedding function
# -------------------------------------------------
def embed_text(text: str) -> np.ndarray:
    response = client.models.embed_content(
        model="models/text-embedding-004",
        contents=text   # ✅ correct format
    )
    return np.array(response.embeddings[0].values)

# -------------------------------------------------
# API endpoint
# -------------------------------------------------
@app.post("/embed")
def generate_embedding(req: TextRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    embedding = embed_text(req.text)

    return {
        "dimension": len(embedding),
        "embedding": embedding.tolist()  # JSON serializable
    }
@app.get("/")
def home():
    return {"status": "running"}
