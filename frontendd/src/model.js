// In-browser TF-IDF + Logistic Regression, matching scikit-learn's transform + predict_proba
// for the exported model (public/model.json). No text ever leaves the browser.
const WORD = /[\p{L}\p{N}_]+/gu; // Python's (?u)\b\w\w+\b == runs of word chars, length >= 2

export function tokenize(text, lowercase = true) {
  const t = lowercase ? text.toLowerCase() : text;
  return (t.match(WORD) || []).filter((w) => [...w].length >= 2);
}

export function createModel(m) {
  const index = new Map(m.vocab.map((w, i) => [w, i]));
  return {
    vocabSize: m.vocab.length,
    explain(text) {
      const counts = new Map();
      for (const w of tokenize(text, m.lowercase)) {
        if (index.has(w)) counts.set(w, (counts.get(w) || 0) + 1);
      }
      if (counts.size === 0) return { prediction: null, realProbability: null, wordsUsed: 0, contributions: {} };
      const words = [...counts.keys()];
      const x = words.map((w) => counts.get(w) * m.idf[index.get(w)]);
      const norm = Math.sqrt(x.reduce((s, v) => s + v * v, 0));
      const contributions = {};
      let z = m.intercept;
      words.forEach((w, i) => {
        const c = (x[i] / norm) * m.coef[index.get(w)];
        contributions[w] = c;
        z += c;
      });
      const realProbability = 1 / (1 + Math.exp(-z));
      let wordsUsed = 0;
      counts.forEach((n) => { wordsUsed += n; });
      return { prediction: realProbability >= 0.5 ? 'Real' : 'Fake', realProbability, wordsUsed, contributions };
    },
  };
}

export async function loadModel(url = `${process.env.PUBLIC_URL || ''}/model.json`) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load the model (${res.status})`);
  return createModel(await res.json());
}
