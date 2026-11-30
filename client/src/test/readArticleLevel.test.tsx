import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ReadArticle from '../pages/ReadArticle';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const api = vi.hoisted(() => ({
  getNewsArticle: vi.fn(),
  streamNewsArticleRewrite: vi.fn(),
}));

vi.mock('../api', () => api);

vi.mock('../hooks/useAuth', () => ({
  // A profile level is set: the reader must still open on the original text.
  useAuth: () => ({
    user: { id: 'user-1', native_language: 'en', target_language: 'pt', cefr_level: 'B1' },
    loading: false,
  }),
}));

vi.mock('../hooks/useSavedWords', () => ({
  useSavedWords: () => ({
    savedWordsSet: new Set<string>(),
    isWordSaved: () => false,
    isDefinitionSaved: () => false,
    addWord: vi.fn(),
    addOptimistic: vi.fn(),
    removeWord: vi.fn(),
  }),
}));

const ORIGINAL_ARTICLE = {
  title: 'Notícia',
  source: 'Fonte',
  link: 'https://example.test/noticia',
  image: null,
  body: 'Texto original do artigo.',
  level: null,
};

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('ReadArticle reading level', () => {
  let container: HTMLDivElement;
  let root: Root | undefined;

  beforeEach(() => {
    api.getNewsArticle.mockReset().mockResolvedValue(ORIGINAL_ARTICLE);
    api.streamNewsArticleRewrite.mockReset().mockImplementation(async (_lang, _index, level, handlers) => {
      handlers.onMeta({ ...ORIGINAL_ARTICLE, body: null, level });
      handlers.onDone({ ...ORIGINAL_ARTICLE, body: `Texto em ${level}.`, level });
    });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    if (root) act(() => root?.unmount());
    container.remove();
    root = undefined;
  });

  function renderReader() {
    act(() => {
      root?.render(
        <MemoryRouter initialEntries={['/read/pt/3']}>
          <Routes>
            <Route path="/read/:lang/:index" element={<ReadArticle />} />
          </Routes>
        </MemoryRouter>,
      );
    });
  }

  function trigger() {
    return container.querySelector<HTMLButtonElement>('.read-level-trigger');
  }

  it('opens on the original text even when the profile has a CEFR level', async () => {
    renderReader();
    await flush();

    expect(api.getNewsArticle).toHaveBeenCalledWith('pt', 3, null);
    expect(api.streamNewsArticleRewrite).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Texto original do artigo.');
    expect(trigger()).toHaveAttribute('aria-label', 'Reading level: Original');
    expect(container.querySelector('select')).toBeNull();
  });

  it('rewrites only after a level is chosen from the menu', async () => {
    renderReader();
    await flush();

    act(() => trigger()?.click());
    const options = [...container.querySelectorAll<HTMLLIElement>('[role="option"]')];
    expect(options.map((option) => option.querySelector('.read-level-option-name')?.textContent))
      .toEqual(['Original', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    act(() => options[3].click());
    await flush();

    expect(api.streamNewsArticleRewrite).toHaveBeenCalledTimes(1);
    expect(api.streamNewsArticleRewrite.mock.calls[0].slice(0, 3)).toEqual(['pt', 3, 'B1']);
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(trigger()).toHaveAttribute('aria-label', 'Reading level: B1');
  });

  it('closes the menu with Escape without changing the level', async () => {
    renderReader();
    await flush();

    act(() => trigger()?.click());
    const list = container.querySelector('[role="listbox"]');
    expect(list).not.toBeNull();
    act(() => {
      list?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(api.streamNewsArticleRewrite).not.toHaveBeenCalled();
    expect(trigger()).toHaveAttribute('aria-label', 'Reading level: Original');
  });

  it('uses the shared styled Back button', async () => {
    renderReader();
    await flush();
    expect(container.querySelector('button.back-button')).toHaveTextContent('Back');
  });
});
