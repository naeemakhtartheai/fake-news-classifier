"""TF-IDF + Logistic Regression inference with plain NumPy, from model/model.json.

Reproduces scikit-learn's TfidfVectorizer.transform + LogisticRegression.predict_proba for the
exported model, so no particular scikit-learn version is needed to serve it.
"""
import json
import os
import re
from collections import Counter

import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "model", "model.json")


class NewsModel:
    def __init__(self, path=MODEL_PATH):
        with open(path, encoding="utf-8") as f:
            m = json.load(f)
        self.pattern = re.compile(m["token_pattern"])
        self.lowercase = m["lowercase"]
        self.index = {w: i for i, w in enumerate(m["vocab"])}
        self.vocab = m["vocab"]
        self.idf = np.asarray(m["idf"])
        self.coef = np.asarray(m["coef"])
        self.intercept = float(m["intercept"])
        self.labels = m["labels"]

    def tokens(self, text):
        return self.pattern.findall(text.lower() if self.lowercase else text)

    def explain(self, text, top=8):
        counts = Counter(t for t in self.tokens(text) if t in self.index)
        if not counts:
            return {"prediction": None, "real_probability": None, "words_used": 0, "reasons": []}
        idx = np.fromiter((self.index[w] for w in counts), int)
        x = np.fromiter(counts.values(), float) * self.idf[idx]
        x /= np.linalg.norm(x)
        contrib = x * self.coef[idx]
        z = float(contrib.sum() + self.intercept)
        p_real = 1.0 / (1.0 + np.exp(-z))
        order = np.argsort(-np.abs(contrib))[:top]
        reasons = [{"word": self.vocab[idx[i]], "weight": round(float(contrib[i]), 4),
                    "points_to": "Real" if contrib[i] > 0 else "Fake"} for i in order]
        return {"prediction": "Real" if p_real >= 0.5 else "Fake", "real_probability": round(p_real, 4),
                "words_used": int(sum(counts.values())), "reasons": reasons}
