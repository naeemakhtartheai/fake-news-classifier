import os
import time

from flask import Flask, jsonify, request
from flask_cors import CORS

from predictor import NewsModel

MAX_CHARS = 50_000
app = Flask(__name__)
CORS(app)  # allow the React front end to call the API
model = NewsModel()


@app.get("/health")
def health():
    return jsonify(status="ok", model="TF-IDF + Logistic Regression", vocabulary=len(model.vocab))


@app.post("/predict")
def predict():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", "")).strip()
    if not text:
        return jsonify(error="No text provided"), 400
    if len(text) > MAX_CHARS:
        return jsonify(error=f"Text is too long (max {MAX_CHARS:,} characters)"), 413
    t0 = time.perf_counter()
    result = model.explain(text)
    if result["prediction"] is None:
        return jsonify(error="None of the words in this text are known to the model. "
                             "Paste a longer English news article."), 422
    p = result["real_probability"]
    result.update(confidence=round(max(p, 1 - p), 4), latency_ms=round((time.perf_counter() - t0) * 1000, 2))
    return jsonify(result)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 5000)), debug=False)
