import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSavedLemma } from '../enrichWord.js';

// "sobre" in Portuguese Wiktionary: its own preposition sense plus
// "form of sobrar" senses, expanded with sobrar's verb senses.
const sobrarGlosses = new Set(['to be left over, remain', 'to be in excess']);

test('a preposition with a blank Gemini lemma stays under the clicked word', () => {
  assert.equal(resolveSavedLemma({
    geminiLemma: '',
    partOfSpeech: 'preposition',
    targetLang: 'pt',
    definition: 'about, concerning',
    resolvedLemma: 'sobrar',
    lemmaDerivedGlosses: sobrarGlosses,
  }), null);
});

test('an inflected form whose chosen sense came from the lemma uses that lemma', () => {
  assert.equal(resolveSavedLemma({
    geminiLemma: null,
    partOfSpeech: 'verb',
    targetLang: 'pt',
    definition: 'to be left over, remain',
    resolvedLemma: 'sobrar',
    lemmaDerivedGlosses: sobrarGlosses,
  }), 'sobrar');
});

test("Gemini's lemma wins when it gave one", () => {
  assert.equal(resolveSavedLemma({
    geminiLemma: 'sobrar',
    partOfSpeech: 'verb',
    targetLang: 'pt',
    definition: 'about, concerning',
    resolvedLemma: 'sobrar',
    lemmaDerivedGlosses: sobrarGlosses,
  }), 'sobrar');
  assert.equal(resolveSavedLemma({
    geminiLemma: 'to work',
    partOfSpeech: 'verb',
    targetLang: 'en',
    definition: 'to do a job',
    resolvedLemma: null,
    lemmaDerivedGlosses: new Set(),
  }), 'work');
});

test('no Wiktionary lemma and no Gemini lemma leaves the lemma unset', () => {
  assert.equal(resolveSavedLemma({
    geminiLemma: '  ',
    partOfSpeech: 'conjunction',
    targetLang: 'pt',
    definition: 'but',
    resolvedLemma: null,
    lemmaDerivedGlosses: new Set(),
  }), null);
});
