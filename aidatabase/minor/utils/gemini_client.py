"""
LLM Client — OpenAI GPT-4o-mini
================================
Drop-in replacement for the old Gemini client.
All function signatures are identical so no agent files need changes.

Required env var:
  OPENAI_API_KEY=sk-...
"""

from __future__ import annotations

import json
import logging
import os
import time
from typing import Any

from dotenv import load_dotenv
from langchain_openai import ChatOpenAI, OpenAIEmbeddings

load_dotenv()
logger = logging.getLogger(__name__)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL   = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
EMBED_MODEL    = os.getenv("OPENAI_EMBED_MODEL", "text-embedding-3-small")

if not OPENAI_API_KEY:
    logger.error("[LLMClient] OPENAI_API_KEY not set — AI features will fail. Set OPENAI_API_KEY in aidatabase/minor/.env or the environment.")


def get_llm(temperature: float = 0.0, max_tokens: int = 2048) -> ChatOpenAI:
    """Return a configured OpenAI chat LLM."""
    if not OPENAI_API_KEY:
        raise RuntimeError("OPENAI_API_KEY is required for AI interview features.")
    return ChatOpenAI(
        model=OPENAI_MODEL,
        openai_api_key=OPENAI_API_KEY,
        temperature=temperature,
        max_tokens=max_tokens,
    )


def get_embedding_model() -> OpenAIEmbeddings:
    """Return OpenAI embedding model."""
    return OpenAIEmbeddings(
        model=EMBED_MODEL,
        openai_api_key=OPENAI_API_KEY,
    )


def call_llm_json(
    prompt: str,
    *,
    temperature: float = 0.0,
    max_tokens: int = 2048,
    max_retries: int = 2,
    retry_delay: float = 1.5,
) -> dict[str, Any]:
    """
    Call OpenAI and parse the response as JSON.
    Strips markdown fences, retries on parse failure.
    Returns {} on all-retries-exhausted.
    """
    llm = get_llm(temperature=temperature, max_tokens=max_tokens)

    if not OPENAI_API_KEY:
        logger.error("[LLMClient] OPENAI_API_KEY missing — cannot call LLM for JSON responses.")
        return {}

    for attempt in range(max_retries + 1):
        try:
            response = llm.invoke(prompt)
            raw = (response.content or "").strip()

            # Strip markdown fences  ```json ... ```
            if raw.startswith("```"):
                raw = raw.split("```", 2)[1]
                if raw.startswith("json"):
                    raw = raw[4:]
            if raw.endswith("```"):
                raw = raw.rsplit("```", 1)[0]

            # Find first { to last }
            start = raw.find("{")
            end   = raw.rfind("}")
            if start != -1 and end > start:
                raw = raw[start : end + 1]

            return json.loads(raw)

        except json.JSONDecodeError:
            logger.warning("Attempt %d: response was not valid JSON", attempt + 1)
            if attempt < max_retries:
                time.sleep(retry_delay)

        except Exception as e:
            logger.error("Attempt %d: LLM call failed: %s", attempt + 1, e)
            if attempt < max_retries:
                time.sleep(retry_delay)

    logger.error("All LLM retries exhausted. Returning empty dict.")
    return {}


def call_llm_text(
    prompt: str,
    *,
    temperature: float = 0.4,
    max_tokens: int = 2048,
    max_retries: int = 2,
) -> str:
    """Call OpenAI and return plain text response."""
    llm = get_llm(temperature=temperature, max_tokens=max_tokens)

    if not OPENAI_API_KEY:
        logger.error("[LLMClient] OPENAI_API_KEY missing — cannot call LLM for text responses.")
        return ""

    for attempt in range(max_retries + 1):
        try:
            response = llm.invoke(prompt)
            return (response.content or "").strip()
        except Exception as e:
            logger.error("Attempt %d: text call failed: %s", attempt + 1, e)
            if attempt < max_retries:
                time.sleep(1.0)

    return ""
