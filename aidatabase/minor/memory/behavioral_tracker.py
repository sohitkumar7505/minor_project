"""
Behavioral Tracker
====================
Text-based behavioral analysis from candidate answers.
Pure algorithmic — no LLM calls — for real-time speed.

Tracks: response depth, confidence indicators, uncertainty markers,
structure quality, and specificity.
"""

from __future__ import annotations

import logging
import re
from typing import Any

logger = logging.getLogger(__name__)

# ── Signal Constants ─────────────────────────────────────────────────────────

CONFIDENCE_PHRASES = [
    "i know", "i'm sure", "definitely", "absolutely", "clearly",
    "without a doubt", "i've implemented", "i've built", "i've used",
    "in my experience", "i've worked with", "specifically",
    "for example", "in practice", "the reason is",
]

UNCERTAINTY_PHRASES = [
    "i think", "maybe", "i'm not sure", "probably", "i guess",
    "not exactly", "i believe", "possibly", "it might", "sort of",
    "kind of", "not really sure", "i don't know", "roughly",
    "approximately", "if i remember correctly", "i would assume",
]

STRUCTURE_MARKERS = [
    "first", "second", "third", "additionally", "moreover",
    "furthermore", "in conclusion", "to summarize", "the key point",
    "step 1", "step 2", "on one hand", "on the other hand",
    "the tradeoff", "the advantage", "the disadvantage",
]

SPECIFICITY_TERMS = [
    "o(n)", "o(log n)", "o(1)", "big-o", "time complexity",
    "space complexity", "api", "endpoint", "database", "index",
    "cache", "redis", "docker", "kubernetes", "ci/cd", "jwt",
    "middleware", "controller", "service", "repository pattern",
    "singleton", "factory", "observer", "dependency injection",
]


class BehavioralTracker:
    """Text-based behavioral analysis from candidate answers."""

    def analyze_answer_behavior(
        self,
        answer_text: str,
        response_time_ms: int | None = None,
    ) -> dict[str, Any]:
        """
        Extract behavioral signals from answer text.
        No LLM calls — purely algorithmic for speed.
        """
        if not answer_text or not answer_text.strip():
            return self._empty_analysis()

        lower = answer_text.lower()
        words = answer_text.split()
        word_count = len(words)
        sentences = [s.strip() for s in re.split(r'[.!?]+', answer_text) if s.strip()]
        sentence_count = max(len(sentences), 1)

        # Response depth
        depth = "surface"
        if word_count > 200:
            depth = "deep"
        elif word_count > 80:
            depth = "adequate"

        # Confidence indicators
        confidence_found = [
            phrase for phrase in CONFIDENCE_PHRASES if phrase in lower
        ]
        uncertainty_found = [
            phrase for phrase in UNCERTAINTY_PHRASES if phrase in lower
        ]

        # Confidence ratio
        total_signals = len(confidence_found) + len(uncertainty_found)
        confidence_ratio = (
            len(confidence_found) / total_signals if total_signals > 0 else 0.5
        )

        # Structure quality
        structure_count = sum(1 for m in STRUCTURE_MARKERS if m in lower)
        if structure_count >= 3 and sentence_count >= 4:
            structure = "excellent"
        elif structure_count >= 2 or sentence_count >= 3:
            structure = "good"
        elif sentence_count >= 2:
            structure = "fair"
        else:
            structure = "poor"

        # Specificity score
        specificity_hits = sum(1 for t in SPECIFICITY_TERMS if t in lower)
        specificity_score = min(1.0, specificity_hits / 5)

        # Average sentence length (verbosity check)
        avg_sentence_len = word_count / sentence_count

        return {
            "response_depth": depth,
            "word_count": word_count,
            "sentence_count": sentence_count,
            "confidence_indicators": confidence_found[:5],
            "uncertainty_markers": uncertainty_found[:5],
            "confidence_ratio": round(confidence_ratio, 2),
            "structure_quality": structure,
            "specificity_score": round(specificity_score, 2),
            "avg_sentence_length": round(avg_sentence_len, 1),
            "response_time_ms": response_time_ms,
        }

    def aggregate_behaviors(
        self, observations: list[dict[str, Any]]
    ) -> dict[str, Any]:
        """
        Aggregate behavioral observations across an entire interview
        into a summary profile.
        """
        if not observations:
            return self._empty_summary()

        n = len(observations)
        avg_confidence = sum(
            o.get("confidence_ratio", 0.5) for o in observations
        ) / n
        avg_specificity = sum(
            o.get("specificity_score", 0) for o in observations
        ) / n
        avg_word_count = sum(
            o.get("word_count", 0) for o in observations
        ) / n

        depth_counts = {"surface": 0, "adequate": 0, "deep": 0}
        structure_counts = {"poor": 0, "fair": 0, "good": 0, "excellent": 0}

        for o in observations:
            d = o.get("response_depth", "surface")
            depth_counts[d] = depth_counts.get(d, 0) + 1
            s = o.get("structure_quality", "fair")
            structure_counts[s] = structure_counts.get(s, 0) + 1

        dominant_depth = max(depth_counts, key=depth_counts.get)  # type: ignore
        dominant_structure = max(structure_counts, key=structure_counts.get)  # type: ignore

        # Patterns
        patterns: list[str] = []
        if avg_confidence < 0.3:
            patterns.append("Frequently uses hedging language")
        if avg_confidence > 0.7:
            patterns.append("Speaks with high confidence")
        if avg_word_count < 50:
            patterns.append("Tends to give brief answers")
        if avg_word_count > 200:
            patterns.append("Provides detailed, thorough responses")
        if dominant_depth == "surface":
            patterns.append("Often stays at surface level")
        if avg_specificity > 0.6:
            patterns.append("Uses specific technical terminology")
        if avg_specificity < 0.2:
            patterns.append("Answers tend to be vague")

        return {
            "overall_confidence": round(avg_confidence, 2),
            "overall_specificity": round(avg_specificity, 2),
            "avg_response_length": round(avg_word_count, 0),
            "dominant_depth": dominant_depth,
            "dominant_structure": dominant_structure,
            "behavior_patterns": patterns,
            "observation_count": n,
        }

    def _empty_analysis(self) -> dict[str, Any]:
        return {
            "response_depth": "surface",
            "word_count": 0,
            "sentence_count": 0,
            "confidence_indicators": [],
            "uncertainty_markers": [],
            "confidence_ratio": 0.0,
            "structure_quality": "poor",
            "specificity_score": 0.0,
            "avg_sentence_length": 0.0,
            "response_time_ms": None,
        }

    def _empty_summary(self) -> dict[str, Any]:
        return {
            "overall_confidence": 0.0,
            "overall_specificity": 0.0,
            "avg_response_length": 0,
            "dominant_depth": "surface",
            "dominant_structure": "fair",
            "behavior_patterns": [],
            "observation_count": 0,
        }
