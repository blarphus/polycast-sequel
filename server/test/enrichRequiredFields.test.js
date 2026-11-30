import assert from 'node:assert/strict';
import test from 'node:test';
import { hasRequiredEnrichFields } from '../enrichWord.js';

const SHORT = 'TRANSLATION // IMAGE_TERM // LEMMA';
const ENTRY = 'TRANSLATION // DEFINITION // PART_OF_SPEECH // IMAGE_TERM // LEMMA';

test('prepositions and other uninflected words may leave LEMMA blank', () => {
  // Gemini's actual reply for Portuguese "sobre", following FIELD_LEMMA's
  // instruction to leave the lemma empty for prepositions.
  assert.equal(hasRequiredEnrichFields('about // about //', SHORT), true);
  assert.equal(hasRequiredEnrichFields('about // book on table // ', SHORT), true);
  assert.equal(
    hasRequiredEnrichFields('about // concerning a particular topic or subject // preposition // book //', ENTRY),
    true,
  );
});

test('filled-in replies still pass', () => {
  assert.equal(hasRequiredEnrichFields('promise // handshake // promessa', SHORT), true);
});

test('required fields may not be blank', () => {
  assert.equal(hasRequiredEnrichFields(' // about // sobre', SHORT), false);
  assert.equal(hasRequiredEnrichFields('about //  // sobre', SHORT), false);
  assert.equal(hasRequiredEnrichFields('about //  // preposition // book // sobre', ENTRY), false);
});

test('every field position must be present, even an optional one', () => {
  assert.equal(hasRequiredEnrichFields('about // about', SHORT), false);
  assert.equal(hasRequiredEnrichFields('about', SHORT), false);
  assert.equal(hasRequiredEnrichFields('', SHORT), false);
  assert.equal(hasRequiredEnrichFields(null, SHORT), false);
});
