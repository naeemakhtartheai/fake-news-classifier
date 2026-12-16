# Fake News Classifier

Paste a news article and get a **Real** or **Fake** prediction. A classic NLP baseline, **TF-IDF features + Logistic Regression**, trained on the Kaggle *Fake and Real News* dataset, served by a Flask API with a React front end.

## Architecture

```mermaid
flowchart LR
    U[React UI<br/>paste article] -- POST /predict JSON --> F[Flask API]
    F --> V[TF-IDF vectorizer]
    V --> M[Logistic Regression]
    M -- Real / Fake --> U
```

| Path | Role |
|---|---|
| `backend/app.py` | Flask API: vectorizes text and returns the label |
| `backend/model/` | Saved TF-IDF vectorizer and Logistic Regression model |
| `frontendd/src/App.js` | Text input and result display |

## Setup

Python 3.9–3.11 and Node.js 18+.

```bash
git clone https://github.com/naeemakhtartheai/fake-news-classifier.git
cd fake-news-classifier/backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py                                      # http://127.0.0.1:5000
```

```bash
cd fake-news-classifier/frontendd
npm install
npm start                                          # http://localhost:3000
```

The saved model was created with scikit-learn 1.2.2, which is pinned so it loads correctly.

## API

`POST /predict`

```json
{ "text": "WASHINGTON (Reuters) - The Senate voted on Tuesday..." }
```

```json
{ "prediction": "Real" }
```

## Limitations

This model learns **writing style of its training sources**, not whether a claim is true.

- In this dataset nearly all real articles come from Reuters and often start with a "(Reuters)" dateline, so the model can lean on source cues rather than content.
- News from other outlets, other years (the data is mostly 2016–2017 US politics), or other languages will be much less reliable.
- The training notebook and evaluation metrics are not yet in the repo.

## Next steps

- Add the training notebook with a held-out test set and metrics
- Remove source cues (datelines, outlet names) before training and compare
- Compare against a fine-tuned transformer baseline

## License

MIT
