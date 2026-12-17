import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import { loadModel } from './model';

export const SAMPLES = [
  {
    label: '📰 Wire-service style',
    text:
      'WASHINGTON - Lawmakers on Tuesday approved a revised spending bill after weeks of negotiations, sending the ' +
      'measure to the president, who is expected to sign it, officials said. The bill includes funding for roads and ' +
      'bridges and extends several tax provisions, according to a statement released by the committee. Opposition ' +
      'members said they would continue to seek changes next year.',
  },
  {
    label: '🔥 Clickbait style',
    text:
      "BREAKING: You won't believe what this senator just admitted on live TV!!! The mainstream media is desperately " +
      'trying to hide this video from you. Share it with everyone before it gets deleted. This is the scandal they ' +
      "don't want you to see, and it proves everything we have been saying all along.",
  },
  {
    label: '🧪 Limits test: true fact, hype style',
    text:
      "BREAKING!!! You won't believe this video: scientists just confirmed that water boils at 100 degrees Celsius at " +
      'sea level. Share this with everyone right now before it gets deleted!',
  },
];

const MIN_WORDS = 30;
const HISTORY_KEY = 'newslens-history';

function readHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function Highlighted({ text, contributions }) {
  const max = Math.max(1e-9, ...Object.values(contributions).map(Math.abs));
  const parts = text.split(/([\p{L}\p{N}_]+)/u);
  return (
    <p className="highlighted">
      {parts.map((part, i) => {
        const c = i % 2 === 1 ? contributions[part.toLowerCase()] : undefined;
        if (c === undefined) return <React.Fragment key={i}>{part}</React.Fragment>;
        const a = Math.min(1, 0.15 + (0.85 * Math.abs(c)) / max);
        const rgb = c > 0 ? '52,211,153' : '248,113,113';
        return (
          <mark key={i} style={{ background: `rgba(${rgb},${a * 0.55})` }} title={`${c > 0 ? 'Real' : 'Fake'} ${c.toFixed(3)}`}>
            {part}
          </mark>
        );
      })}
    </p>
  );
}

function Reasons({ contributions }) {
  const sorted = Object.entries(contributions).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const real = sorted.filter(([, c]) => c > 0).slice(0, 6);
  const fake = sorted.filter(([, c]) => c < 0).slice(0, 6);
  const max = Math.max(1e-9, ...sorted.map(([, c]) => Math.abs(c)));
  const list = (items, cls) =>
    items.length ? (
      items.map(([w, c]) => (
        <li key={w}>
          <span>{w}</span>
          <div className="mini">
            <div className={cls} style={{ width: `${(100 * Math.abs(c)) / max}%` }} />
          </div>
        </li>
      ))
    ) : (
      <li className="muted">None</li>
    );
  return (
    <div className="reasons">
      <div>
        <h4 className="ok">Pushed toward Real</h4>
        <ul>{list(real, 'ok')}</ul>
      </div>
      <div>
        <h4 className="bad">Pushed toward Fake</h4>
        <ul>{list(fake, 'bad')}</ul>
      </div>
    </div>
  );
}

function Result({ result, text }) {
  const isReal = result.prediction === 'Real';
  const p = result.realProbability;
  const conf = Math.max(p, 1 - p);
  const strength = conf >= 0.9 ? 'strongly' : conf >= 0.7 ? 'mostly' : 'slightly';
  return (
    <div className="result" data-testid="result">
      <div className="verdict">
        <span className={`badge ${isReal ? 'ok' : 'bad'}`}>{isReal ? '✓ Reads like real news' : '⚠ Reads like fake news'}</span>
        <span className="conf">{(conf * 100).toFixed(1)}% confidence</span>
      </div>
      <p className="summary">
        This text {strength} matches the writing style of the <b>{isReal ? 'real' : 'fake'}</b> news articles the model
        learned from. That is a judgement about <i>style</i>, not a fact check.
      </p>
      <div className="gauge" aria-label="Fake to Real scale">
        <div className="track" />
        <div className="marker" style={{ left: `${p * 100}%` }} />
        <div className="ends">
          <span>Fake</span>
          <span>Real</span>
        </div>
      </div>
      <div className="kpis">
        <div>
          <small>Real probability</small>
          <b>{(p * 100).toFixed(1)}%</b>
        </div>
        <div>
          <small>Known words</small>
          <b>{result.wordsUsed}</b>
        </div>
        <div>
          <small>Time</small>
          <b>{result.ms < 1 ? '<1' : result.ms.toFixed(0)} ms</b>
        </div>
      </div>
      {result.wordsUsed < MIN_WORDS && (
        <div className="warn">Only {result.wordsUsed} known words. Short texts give unreliable results; paste a full article.</div>
      )}
      <h3>Why: word by word</h3>
      <div className="legend">
        <span className="ok">■ toward Real</span> <span className="bad">■ toward Fake</span>{' '}
        <span className="muted">stronger colour = bigger influence</span>
      </div>
      <Highlighted text={text} contributions={result.contributions} />
      <Reasons contributions={result.contributions} />
    </div>
  );
}

export default function App() {
  const [model, setModel] = useState(null);
  const [modelError, setModelError] = useState('');
  const [text, setText] = useState('');
  const [analyzed, setAnalyzed] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState(readHistory);

  useEffect(() => {
    loadModel().then(setModel).catch((e) => setModelError(e.message));
  }, []);

  const words = useMemo(() => (text.trim() ? text.trim().split(/\s+/).length : 0), [text]);

  const analyze = useCallback(
    (input = text) => {
      setError('');
      if (!input.trim()) return setError('Paste or type a news article first.');
      const t0 = performance.now();
      const r = model.explain(input);
      if (!r.prediction) {
        setResult(null);
        return setError('None of these words are known to the model. Paste a longer English news article.');
      }
      r.ms = performance.now() - t0;
      setResult(r);
      setAnalyzed(input);
      const item = { text: input, prediction: r.prediction, p: r.realProbability };
      const next = [item, ...history.filter((h) => h.text !== input)].slice(0, 6);
      setHistory(next);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* storage full or blocked: history just isn't saved */
      }
    },
    [model, text, history],
  );

  const pick = (t) => {
    setText(t);
    if (model) analyze(t);
  };

  return (
    <div className="app">
      <header>
        <div className="brand">
          <span className="logo">◉</span>NewsLens
        </div>
        <div className={`status ${model ? 'on' : modelError ? 'off' : ''}`}>
          <i />
          {model ? 'Model ready · runs in your browser' : modelError ? 'Model failed to load' : 'Loading model…'}
        </div>
      </header>

      <section className="hero">
        <h1>
          Does this article <em>read</em> like real news?
        </h1>
        <p>
          Paste any English news text. NewsLens scores it instantly and shows exactly which words pushed it toward real
          or fake. Everything runs in your browser: your text never leaves your device.
        </p>
      </section>

      {modelError && <div className="error">{modelError}. Refresh the page to try again.</div>}

      <main>
        <section className="panel">
          <label htmlFor="news" className="label">
            News article
          </label>
          <textarea
            id="news"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && model) analyze();
            }}
            placeholder="Paste a news article here…"
            rows={11}
          />
          <div className="row">
            <span className="muted">
              {words} words {words > 0 && words < MIN_WORDS && '· longer text gives better results'}
            </span>
            {text && (
              <button className="link" onClick={() => { setText(''); setResult(null); setError(''); }}>
                Clear
              </button>
            )}
          </div>
          <button className="primary" disabled={!model} onClick={() => analyze()}>
            {model ? 'Analyze article' : 'Loading model…'}
          </button>
          <p className="muted center">or press Ctrl + Enter</p>
          <div className="samples">
            <span className="muted">Try an example (written for this demo):</span>
            {SAMPLES.map((s) => (
              <button key={s.label} className="chip" onClick={() => pick(s.text)}>
                {s.label}
              </button>
            ))}
          </div>
          <ol className="how">
            <li><b>1</b>Your text is split into words and matched against a 5,000-word vocabulary.</li>
            <li><b>2</b>TF-IDF weights each word by how distinctive it is.</li>
            <li><b>3</b>A Logistic Regression model adds up each word's push toward Real or Fake.</li>
          </ol>
        </section>

        <section className="panel output">
          {error ? (
            <div className="error">{error}</div>
          ) : result ? (
            <Result result={result} text={analyzed} />
          ) : (
            <div className="empty">
              <div className="big">🔎</div>
              <p>Your analysis will appear here.</p>
              <p className="muted">Pick an example on the left to see it in action.</p>
            </div>
          )}
        </section>
      </main>

      {history.length > 0 && (
        <section className="history">
          <h3>Recent checks (saved only on this device)</h3>
          <div className="cards">
            {history.map((h) => (
              <button key={h.text} onClick={() => pick(h.text)}>
                <span className={h.prediction === 'Real' ? 'ok' : 'bad'}>
                  {h.prediction} · {((h.prediction === 'Real' ? h.p : 1 - h.p) * 100).toFixed(1)}%
                </span>
                <small>{h.text.slice(0, 90)}{h.text.length > 90 ? '…' : ''}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="panel limits">
        <h3>⚖️ What this can and can't tell you</h3>
        <ul>
          <li>It judges <b>writing style</b>, not truth. A true story written like clickbait can score as fake. Try the limits test above.</li>
          <li>It learned from a public dataset of mostly 2016–2017 US political news, where most real articles came from one wire service. Other topics, outlets, years and languages are less reliable.</li>
          <li>Use it as a quick signal to look closer, then check the source and other outlets before trusting or sharing.</li>
        </ul>
      </section>

      <footer>
        TF-IDF + Logistic Regression · Built by Muhammad Naeem Akhtar ·{' '}
        <a href="https://github.com/naeemakhtartheai/fake-news-classifier">Source on GitHub</a>
      </footer>
    </div>
  );
}
