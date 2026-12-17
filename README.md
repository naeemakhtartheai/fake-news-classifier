# ◉ NewsLens: Fake News Classifier

**Does this article *read* like real news?** Paste any English news text and NewsLens scores it instantly, highlights every word that pushed it toward *real* or *fake*, and explains the result in plain language. The model runs **entirely in your browser**, so your text never leaves your device.

**Live demo:** https://fake-news-classifier-nine.vercel.app

![NewsLens](docs/screenshot.png)

## What you get

- **Instant verdict** with confidence and a Fake ↔ Real gauge.
- **Word-by-word explanation:** the text is highlighted green or red by each word's influence, plus the top words on each side.
- **Honest by design:** a "limits test" example shows that a true fact written like clickbait scores as fake, because the model judges *style*, not truth. Short texts get a warning.
- **Private:** inference happens in the browser, and recent checks are saved only on your device.
- **Works on mobile**, with a keyboard shortcut (Ctrl + Enter) on desktop.
- **Optional REST API** (Flask) for other apps, with the same explanations.

<img src="docs/mobile-limits.png" width="300" alt="Limits test on mobile">

## How it works

```mermaid
flowchart LR
    T[Article text] --> K[Tokenize<br/>words of 2+ letters]
    K --> V[TF-IDF<br/>5,000-word vocabulary]
    V --> L[Logistic Regression<br/>sum of word weights]
    L --> P[Real probability]
    L --> E[Per-word contributions<br/>= highlights]
```

The model is a classic NLP baseline, **TF-IDF features + Logistic Regression**, trained on the Kaggle *Fake and Real News* dataset. Because it is linear, each word's contribution (its TF-IDF value × its weight) adds up exactly to the score, so the highlights are the model's real reasoning, not an approximation.

The original scikit-learn 1.2.2 pickles are exported once to a portable `model.json` (vocabulary, IDF weights, coefficients) by `backend/tools/export_model.py`. Both the browser (`frontendd/src/model.js`) and the API (`backend/predictor.py`) compute the same maths from that file. Tests check that they match the original scikit-learn model, to within 0.001 probability, on 62 varied texts.

| Path | Role |
|---|---|
| `frontendd/src/model.js` | In-browser tokenizer, TF-IDF and Logistic Regression |
| `frontendd/src/App.js` | NewsLens UI |
| `frontendd/public/model.json` | Exported model (137 KB) |
| `backend/predictor.py` | Same model in NumPy, no scikit-learn needed |
| `backend/app.py` | Optional Flask API |
| `backend/tools/export_model.py` | Converts the original pickles to `model.json` |

## Run it locally

**Windows:** double-click `run.bat`. **macOS / Linux:** `./run.sh`. Both need [Node.js](https://nodejs.org) 18+ and open http://localhost:3000.

Or by hand:

```bash
git clone https://github.com/naeemakhtartheai/fake-news-classifier.git
cd fake-news-classifier/frontendd
npm ci
npm start
```

## Optional API

Python 3.9+; only Flask and NumPy are needed.

```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py                                      # http://127.0.0.1:5000
```

`POST /predict` with `{"text": "..."}` returns:

```json
{ "prediction": "Real", "real_probability": 0.9949, "confidence": 0.9949, "words_used": 31,
  "reasons": [{ "word": "said", "weight": 2.1791, "points_to": "Real" }], "latency_ms": 0.4 }
```

Errors: `400` (no text), `413` (over 50,000 characters), `422` (no known words). `GET /health` reports status.

## Tests

```bash
cd frontendd && CI=true npm test          # parity with scikit-learn + UI tests
cd backend && pip install pytest && pytest -q
```

## Limitations

This model learns **the writing style of its training sources**, not whether a claim is true.

- In this dataset nearly all real articles come from Reuters and often start with a "(Reuters)" dateline, so the model can lean on source cues such as "said" and weekday names rather than content.
- News from other outlets, other years (the data is mostly 2016–2017 US politics), or other languages will be much less reliable.
- The training notebook and evaluation metrics are not yet in the repo, so no accuracy figure is claimed here.

## License

MIT
