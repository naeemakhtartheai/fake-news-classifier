"""Convert the original scikit-learn 1.2.2 pickles into a portable model.json.

The JSON holds the vocabulary, IDF weights and Logistic Regression weights, so the model
can run with plain NumPy (backend) or JavaScript (browser) on any Python/scikit-learn version.
Only this script needs scikit-learn 1.2.2:  pip install scikit-learn==1.2.2 "numpy<2"
"""
import json
import os
import pickle

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(HERE, "model", "tfidf_vectorizer.pkl"), "rb") as f:
    vec = pickle.load(f)
with open(os.path.join(HERE, "model", "fake_vs_real_news_model.pkl"), "rb") as f:
    clf = pickle.load(f)

vocab = sorted(vec.vocabulary_, key=vec.vocabulary_.get)
assert list(clf.classes_) == [0, 1]  # 0 = Fake, 1 = Real
out = {
    "format": "tfidf-logreg/1",
    "token_pattern": vec.token_pattern, "lowercase": vec.lowercase, "norm": vec.norm,
    "sublinear_tf": vec.sublinear_tf, "labels": ["Fake", "Real"],
    "vocab": vocab,
    "idf": [round(float(x), 6) for x in vec.idf_],
    "coef": [round(float(x), 6) for x in clf.coef_[0]],
    "intercept": round(float(clf.intercept_[0]), 6),
}
for path in [os.path.join(HERE, "model", "model.json"),
             os.path.join(HERE, "..", "frontendd", "public", "model.json")]:
    with open(path, "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print("wrote", os.path.normpath(path), os.path.getsize(path) // 1024, "KB")
