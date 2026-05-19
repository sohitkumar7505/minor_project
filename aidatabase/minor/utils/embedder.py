from utils.gemini_client import get_embedding_model as _get_openai_embedder

def get_embedding_model():
    """Return OpenAI embedding model (text-embedding-3-small)."""
    return _get_openai_embedder()