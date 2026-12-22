"""Local semantic ranking for the lesson catalog.

The index is generated on a development machine with scripts/build_search_index.py.
The model is loaded lazily so a missing index or optional dependency never prevents
the Flask app or its lexical-search fallback from starting.
"""
from __future__ import annotations

import json
import threading
from pathlib import Path

import numpy as np


class SemanticSearch:
    def __init__(self, index_path: Path, model_name: str = "BAAI/bge-small-en-v1.5", cache_dir: str | None = None):
        self.index_path = Path(index_path)
        self.model_name = model_name
        self.cache_dir = cache_dir
        self._vectors: dict[str, np.ndarray] | None = None
        self._model = None
        self._lock = threading.Lock()

    def _load_vectors(self) -> dict[str, np.ndarray] | None:
        if self._vectors is not None:
            return self._vectors
        if not self.index_path.is_file():
            return None
        try:
            data = json.loads(self.index_path.read_text(encoding="utf-8"))
            if data.get("model") != self.model_name:
                return None
            self._vectors = {
                code: np.asarray(vector, dtype=np.float32)
                for code, vector in data.get("vectors", {}).items()
            }
        except (OSError, ValueError, TypeError, json.JSONDecodeError):
            self._vectors = None
        return self._vectors

    def _embed(self, text: str) -> np.ndarray | None:
        with self._lock:
            try:
                if self._model is None:
                    from fastembed import TextEmbedding
                    self._model = TextEmbedding(model_name=self.model_name, cache_dir=self.cache_dir)
                return next(iter(self._model.embed([text]))).astype(np.float32)
            except Exception:
                # Search remains available through the lexical fallback.
                self._model = None
                return None

    @staticmethod
    def _unit(vector: np.ndarray) -> np.ndarray:
        norm = float(np.linalg.norm(vector))
        return vector / norm if norm else vector

    def rank(self, query: str, rows: list) -> list[tuple[object, float]] | None:
        """Return (row, score) pairs, or None when semantic search is unavailable."""
        vectors = self._load_vectors()
        if not query.strip() or not vectors:
            return None
        query_vector = self._embed(query)
        if query_vector is None:
            return None
        query_vector = self._unit(query_vector)
        query_text = query.casefold()
        query_terms = query_text.split()
        ranked = []
        for row in rows:
            vector = vectors.get(row["code"])
            if vector is None or vector.shape != query_vector.shape:
                continue
            score = float(np.dot(query_vector, self._unit(vector)))
            searchable = " ".join(str(row[key]) for key in (
                "code", "title", "description", "topic_title", "summary"
            )).casefold()
            if query_text in searchable:
                score += 0.2
            if query_terms and all(term in searchable for term in query_terms):
                score += 0.1
            if row["code"].casefold() == query_text:
                score += 1.0
            ranked.append((row, score))
        if not ranked:
            return None
        ranked.sort(key=lambda item: (-item[1], item[0]["position"]))
        return ranked
