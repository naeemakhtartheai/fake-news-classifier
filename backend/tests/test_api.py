"""Run from backend/:  pytest -q"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app import app  # noqa: E402

client = app.test_client()
REAL = ("WASHINGTON - Lawmakers on Tuesday approved a revised spending bill after weeks of negotiations, "
        "officials said, according to a statement released by the committee.")
FAKE = "BREAKING: You won't believe this video!!! Share it before it gets deleted, they don't want you to see it."


def test_health():
    assert client.get("/health").get_json()["status"] == "ok"


def test_real_and_fake():
    r = client.post("/predict", json={"text": REAL}).get_json()
    assert r["prediction"] == "Real" and r["confidence"] > 0.9 and r["reasons"]
    assert client.post("/predict", json={"text": FAKE}).get_json()["prediction"] == "Fake"


def test_bad_input():
    assert client.post("/predict", json={}).status_code == 400
    assert client.post("/predict", data="not json").status_code == 400
    assert client.post("/predict", json={"text": "zzzz qqqq"}).status_code == 422
    assert client.post("/predict", json={"text": "a " * 30000}).status_code == 413


def test_browser_and_backend_models_identical():
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    paths = [os.path.join(here, "model", "model.json"), os.path.join(here, "..", "frontendd", "public", "model.json")]
    contents = []
    for p in paths:
        with open(p, "rb") as f:
            contents.append(f.read())
    assert contents[0] == contents[1]
