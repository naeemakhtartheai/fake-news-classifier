import fs from 'fs';
import path from 'path';
import { render, screen, fireEvent } from '@testing-library/react';
import App, { SAMPLES } from './App';

beforeEach(() => {
  localStorage.clear();
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/model.json'), 'utf8'));
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(json) }));
});

test('loads the model and explains a sample', async () => {
  render(<App />);
  expect(await screen.findByText(/Model ready/)).toBeInTheDocument();
  fireEvent.click(screen.getByText(SAMPLES[1].label));
  expect(await screen.findByText(/Reads like fake news/)).toBeInTheDocument();
  expect(screen.getByText('Pushed toward Fake')).toBeInTheDocument();
  expect(screen.getByText(/Recent checks/)).toBeInTheDocument();
});

test('empty input shows a friendly message', async () => {
  render(<App />);
  await screen.findByText(/Model ready/);
  fireEvent.click(screen.getByText('Analyze article'));
  expect(screen.getByText(/Paste or type a news article first/)).toBeInTheDocument();
});

test('shows an error if the model cannot load', async () => {
  global.fetch = jest.fn(() => Promise.resolve({ ok: false, status: 404 }));
  render(<App />);
  expect(await screen.findByText(/Model failed to load/)).toBeInTheDocument();
});
