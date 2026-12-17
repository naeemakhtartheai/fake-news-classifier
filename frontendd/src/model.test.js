import fs from 'fs';
import path from 'path';
import { createModel, tokenize } from './model';
import fixtures from './parity.fixture.json';

const model = createModel(JSON.parse(fs.readFileSync(path.join(__dirname, '../public/model.json'), 'utf8')));

test('tokenizer matches scikit-learn token_pattern', () => {
  expect(tokenize("U.S. e-mail don't a café, 日本語!")).toEqual(['mail', 'don', 'café', '日本語']);
});

test('browser model matches the original scikit-learn model', () => {
  for (const f of fixtures) {
    const r = model.explain(f.text);
    expect(Math.abs(r.realProbability - f.p)).toBeLessThan(1e-3);
    expect(r.prediction).toBe(f.p >= 0.5 ? 'Real' : 'Fake');
  }
});

test('unknown words give no prediction', () => {
  expect(model.explain('zzzz qqqq').prediction).toBeNull();
});
