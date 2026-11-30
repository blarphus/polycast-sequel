import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const source = await readFile(new URL('../shared/wordPopupCore.js', import.meta.url), 'utf8');

function makeDom() {
  const dom = new JSDOM('<!doctype html><body><span id="word">centenar</span></body>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  Object.defineProperty(dom.window, 'innerWidth', { configurable: true, value: 1200 });
  Object.defineProperty(dom.window, 'innerHeight', { configurable: true, value: 800 });
  dom.window.ResizeObserver = class { observe() {} disconnect() {} };
  const word = dom.window.document.querySelector('#word');
  word.getBoundingClientRect = () => ({
    left: 400, right: 470, top: 700, bottom: 725, width: 70, height: 25,
  });
  dom.window.document.elementFromPoint = () => word;
  dom.window.eval(source);
  return { dom, word };
}

test('popup points to and raises the selected word until destroyed', () => {
  const { dom, word } = makeDom();
  const popup = dom.window.PolycastWordPopup.createWordPopup({
    word: 'centenar',
    sentence: 'Un centenar de pensamientos.',
    anchorRect: word.getBoundingClientRect(),
    handlers: { lookup: () => new Promise(() => {}) },
  });

  const pointer = dom.window.document.querySelector('.pc-popup-pointer');
  assert.ok(pointer);
  assert.equal(pointer.dataset.placement, 'above');
  assert.equal(pointer.style.left, '435px');
  assert.ok(word.classList.contains('pc-popup-anchor-selected'));

  popup.destroy();
  assert.equal(dom.window.document.querySelector('.pc-popup-pointer'), null);
  assert.equal(word.classList.contains('pc-popup-anchor-selected'), false);
});

test('part of speech is in the header and explain controls follow the definition', async () => {
  const { dom, word } = makeDom();
  const popup = dom.window.PolycastWordPopup.createWordPopup({
    word: 'centenares',
    sentence: 'Varios centenares de pensamientos.',
    anchorRect: word.getBoundingClientRect(),
    handlers: {
      lookup: () => Promise.resolve({
        valid: true,
        translation: 'hundred',
        definition: 'A context-specific generated explanation.',
        matched_gloss: 'A group of one hundred people or things.',
        part_of_speech: 'noun',
        lemma: 'centenar',
      }),
      explain: () => Promise.resolve({ explanation: 'Used as a collective quantity.' }),
    },
  });
  await new Promise((resolve) => dom.window.setTimeout(resolve, 0));

  const headerPos = popup.el.querySelector('.pc-popup-header-pos');
  const primary = popup.el.querySelector('.pc-popup-primary');
  const body = popup.el.querySelector('.pc-popup-body');
  const explain = popup.el.querySelector('.pc-popup-explain');
  assert.equal(headerPos.textContent, 'noun');
  assert.equal(headerPos.hidden, false);
  assert.equal(body.querySelector('.pc-popup-pos'), null);
  assert.equal(primary.contains(explain), true);
  assert.equal(body.nextElementSibling.contains(explain), true);
  assert.match(body.textContent, /A group of one hundred people or things/);
  assert.doesNotMatch(body.textContent, /context-specific generated explanation/);
  const definition = body.querySelector('.pc-popup-definition--primary');
  const savesAs = body.querySelector('.pc-popup-saves-as');
  assert.ok(definition);
  assert.ok(savesAs);
  assert.ok(definition.compareDocumentPosition(savesAs) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING);

  popup.destroy();
});

test('popup stays where the word was after the caption player redraws it', () => {
  const { dom, word } = makeDom();
  const popup = dom.window.PolycastWordPopup.createWordPopup({
    word: 'centenar',
    sentence: 'Un centenar de pensamientos.',
    anchorRect: word.getBoundingClientRect(),
    handlers: { lookup: () => new Promise(() => {}) },
  });
  const pointer = dom.window.document.querySelector('.pc-popup-pointer');
  const placed = { bottom: popup.el.style.bottom, left: popup.el.style.left, pointerTop: pointer.style.top };
  assert.equal(placed.bottom, '112px');

  // The word moves while it is still on the page (controls appear): follow it.
  word.getBoundingClientRect = () => ({
    left: 400, right: 470, top: 640, bottom: 665, width: 70, height: 25,
  });
  dom.window.dispatchEvent(new dom.window.Event('resize'));
  assert.equal(popup.el.style.bottom, '172px');

  // The player redraws its captions (controls hide): the clicked element is
  // detached and would measure as zeros. The popup stays where the word last was.
  word.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 });
  word.remove();
  dom.window.dispatchEvent(new dom.window.Event('resize'));
  assert.equal(popup.el.style.bottom, '172px');
  assert.equal(popup.el.style.left, placed.left);
  assert.equal(pointer.style.top, '621px');
  assert.ok(dom.window.document.querySelector('.pc-popup'));

  popup.destroy();
});
