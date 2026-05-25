"""
Memory Architecture Package
============================
Production-grade multi-layer memory system for the AI Interview Platform.

Layers:
  - Redis:   Short-term session memory (TTL 6h)
  - MongoDB: Long-term persistent memory (candidate intelligence, history, reports)
  - Qdrant:  Vector similarity search (repo chunks, questions, answers)
"""

from memory.providers.redis_provider import RedisSessionProvider
from memory.providers.mongo_provider import MongoPersistentProvider
from memory.providers.qdrant_provider import QdrantVectorProvider
from memory.session_manager import SessionManager
from memory.repo_cache import RepoCache
from memory.question_memory import QuestionMemory
from memory.candidate_memory import CandidateMemoryManager
from memory.behavioral_tracker import BehavioralTracker
from memory.token_optimizer import TokenOptimizer
from memory.retrieval_orchestrator import MemoryOrchestrator

__all__ = [
    "RedisSessionProvider",
    "MongoPersistentProvider",
    "QdrantVectorProvider",
    "SessionManager",
    "RepoCache",
    "QuestionMemory",
    "CandidateMemoryManager",
    "BehavioralTracker",
    "TokenOptimizer",
    "MemoryOrchestrator",
]
