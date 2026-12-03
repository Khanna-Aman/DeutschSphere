// tests/nlp.test.mjs — deterministic unit tests for the German NLP layer.
// Runs on Node's built-in runner: `node --test tests/`. Imports js/nlp.js
// directly (pure ESM, no DOM). Covers verb lemmatization, noun lemmatization
// with irregular exclusions, Kölner Phonetik, gender prediction, suffix rules,
// and the analyzeText ingestion path used by the Immersion feature.
//
// The lemmatizer/gender predictor are heuristic (documented as best-effort in
// the audit); these tests pin the cases the module handles correctly and the
// invariants (safe on empty/punctuation input), not the known-limitation cases.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  lemmatizeVerb,
  koelnerPhonetik,
  getPhoneticSimilarity,
  predictGender,
  getSuffixRule,
  analyzeText,
} from '../js/nlp.js';

test('lemmatizeVerb resolves irregulars and regular conjugations', () => {
  const cases = {
    machst: 'machen',
    ist: 'sein',
    war: 'sein',
    spielte: 'spielen',
    gegangen: 'gehen',
    gespielt: 'spielen',
    tut: 'tun',
    schrieb: 'schreiben',
  };
  for (const [inp, want] of Object.entries(cases)) {
    assert.equal(lemmatizeVerb(inp), want, `${inp} -> ${want}`);
  }
});

test('koelnerPhonetik produces the canonical phonetic codes', () => {
  assert.equal(koelnerPhonetik('Müller'), '657');
  assert.equal(koelnerPhonetik('Schmidt'), '862');
  assert.equal(koelnerPhonetik('Käse'), '48');
});

test('getPhoneticSimilarity is 100 for identical words and symmetric', () => {
  assert.equal(getPhoneticSimilarity('Müller', 'Müller'), 100);
  assert.equal(
    getPhoneticSimilarity('Wein', 'Rhein'),
    getPhoneticSimilarity('Rhein', 'Wein'),
  );
});

test('analyzeText lemmatizes plurals but preserves irregular singulars', () => {
  const lemmaOf = (w) => analyzeText(w, [])[0]?.lemma;
  // Singulars that must NOT be over-lemmatized (irregular exclusions):
  assert.equal(lemmaOf('Käse'), 'Käse');
  assert.equal(lemmaOf('Straße'), 'Straße');
  // Plurals that must be reduced to their singular:
  assert.equal(lemmaOf('Straßen'), 'Straße');
  assert.equal(lemmaOf('Enden'), 'Ende');
  assert.equal(lemmaOf('Frauen'), 'Frau');
  assert.equal(lemmaOf('Schulen'), 'Schule');
  assert.equal(lemmaOf('Gabeln'), 'Gabel');
});

test('predictGender applies German suffix rules', () => {
  const cases = {
    Zeitung: 'die',   // -ung
    Freiheit: 'die',  // -heit
    Nation: 'die',    // -ion
    Mädchen: 'das',   // -chen
    Motor: 'der',     // -or
    Lampe: 'die',     // -e heuristic
    Lehrer: 'der',    // -er heuristic
  };
  for (const [inp, want] of Object.entries(cases)) {
    assert.equal(predictGender(inp), want, `${inp} -> ${want}`);
  }
});

test('getSuffixRule returns the gender rule for suffixed nouns', () => {
  for (const w of ['Zeitung', 'Freiheit', 'Verwaltung']) {
    const rule = getSuffixRule(w);
    assert.ok(rule && rule.gender === 'die', `${w} -> die`);
  }
});

test('analyzeText resolves known dictionary entries with translation', () => {
  const dict = [{ word: 'der Tisch', meaning: 'table', translation: 'table' }];
  const result = analyzeText('Der Tisch ist groß.', dict);
  const tisch = result.find((r) => r.lemma.toLowerCase() === 'tisch');
  assert.ok(tisch, 'Tisch should be recognised');
  assert.equal(tisch.isKnown, true);
});

test('analyzeText filters stopwords and sub-3-char tokens', () => {
  // "und", "im" are stopwords/short; only content words survive.
  const lemmas = analyzeText('und im Haus', []).map((r) => r.lemma.toLowerCase());
  assert.ok(lemmas.includes('haus'), 'content word kept');
  assert.ok(!lemmas.includes('und'), 'stopword dropped');
  assert.ok(!lemmas.includes('im'), 'short token dropped');
});

test('analyzeText is safe on empty and punctuation-only input', () => {
  assert.deepEqual(analyzeText('', []), []);
  assert.deepEqual(analyzeText('!!! ... ,,,', []), []);
});

test('analyzeText lemmatizes -innen feminine plurals without regressing -nen nouns', () => {
  const lemmaOf = (w) => analyzeText(w, [])[0]?.lemma;
  assert.equal(lemmaOf('Lehrerinnen'), 'Lehrerin');
  assert.equal(lemmaOf('Kellnerinnen'), 'Kellnerin');
  assert.equal(lemmaOf('Freundinnen'), 'Freundin');
  assert.equal(lemmaOf('Personen'), 'Person');
  assert.equal(lemmaOf('Bananen'), 'Banane');
});

test('koelnerPhonetik handles umlauts, eszett, digraphs, and empty inputs', () => {
  assert.equal(koelnerPhonetik(''), '');
  assert.equal(koelnerPhonetik('12345'), '');
  assert.equal(koelnerPhonetik('Straße'), '8278');
  assert.equal(koelnerPhonetik('Breslau'), '1785');
  assert.equal(koelnerPhonetik('Wikipedia'), '3412');
  assert.equal(koelnerPhonetik('Photographie'), '32473');
});

test('getPhoneticSimilarity returns 0 for empty input and stays bounded in [0, 100]', () => {
  assert.equal(getPhoneticSimilarity('', 'Haus'), 0);
  assert.equal(getPhoneticSimilarity('Haus', ''), 0);
  const score = getPhoneticSimilarity('Mutter', 'Butter');
  assert.ok(score >= 0 && score <= 100, `score ${score} out of [0, 100]`);
});

test('analyzeText preserves umlaut-initial German words and stopwords', () => {
  const result = analyzeText('Über die Übung und Öffnungszeit sprechen Ärztinnen.', []);
  const lemmas = result.map((r) => r.lemma);
  assert.ok(lemmas.includes('Übung'), `expected Übung in ${JSON.stringify(lemmas)}`);
  assert.ok(lemmas.includes('Öffnungszeit'), `expected Öffnungszeit in ${JSON.stringify(lemmas)}`);
  assert.ok(lemmas.includes('Ärztin'), `expected Ärztin in ${JSON.stringify(lemmas)}`);
  assert.ok(!lemmas.some((l) => l.toLowerCase().startsWith('ber')), `stopword "Über" must not split into "ber": ${JSON.stringify(lemmas)}`);
});

test('getSuffixRule skips non-noun word classes when specified', () => {
  assert.equal(getSuffixRule('Zeitung', 'Verb'), null);
  assert.equal(getSuffixRule('Zeitung', 'Adjektiv'), null);
  assert.equal(getSuffixRule('Zeitung', 'Nomen')?.gender, 'die');
  assert.equal(getSuffixRule('Kellnerin', 'Noun')?.gender, 'die');
});
