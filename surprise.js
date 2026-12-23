const SHAPES = ['heart', 'star', 'infinity', 'initial', 'tree', 'snowflake'];

export const SURPRISE_SHAPES = Object.freeze([...SHAPES]);

/**
 * Keep the recipient sparkle deliberately small and local. The only
 * recipient data in its URL is the encoded fragment; it is never sent to the
 * server or written to browser storage.
 */
export function normalizeShape(shape) {
  const value = typeof shape === 'string' ? shape.trim().toLowerCase() : '';
  if (value === 'none') return 'none';
  return SHAPES.includes(value) ? value : 'star';
}

export function surpriseURL(card = {}, base = typeof location === 'undefined' ? 'https://xmas.staynsharp.com/' : location.href) {
  const to = typeof card.to === 'string' ? card.to.trim().slice(0, 48) : '';
  const shape = normalizeShape(card.shape);
  if (!to || shape === 'none') return null;

  const source = new URL(base);
  const url = new URL('/light/', source);
  const language = source.searchParams.get('lang') || (typeof location !== 'undefined'
    ? new URLSearchParams(location.search).get('lang')
    : null);
  if (language === 'zh' || language === 'en') url.searchParams.set('lang', language);
  // Do not put the name in a query parameter. URL.hash safely percent-encodes
  // spaces, CJK names and ampersands while keeping the fragment client-only.
  url.hash = `s=${encodeURIComponent(shape)}&n=${encodeURIComponent(to)}`;
  return url.href;
}

const CSS = `
.recipient-surprise{margin:0 auto 18px;text-align:center}
.recipient-surprise a{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:9px 15px;border:1px solid #d9b27e80;border-radius:24px;background:#18121ac7;color:#ffe4b0;text-decoration:none;font-size:14px;line-height:1.3;box-shadow:0 6px 20px #0b08104d;transition:background .24s ease,transform .24s ease,border-color .24s ease}
.recipient-surprise a:hover{background:#2d1d26;color:#fff4d5;border-color:#f4d39f;transform:translateY(-1px)}
.recipient-surprise a:focus-visible{outline:2px solid #fff0b7;outline-offset:3px}
.recipient-surprise .sparkle{font-size:18px;line-height:1}
`;

function installStyles() {
  if (typeof document === 'undefined' || document.head.querySelector('style[data-recipient-surprise]')) return;
  const style = document.createElement('style');
  style.dataset.recipientSurprise = '';
  style.textContent = CSS;
  document.head.append(style);
}

function chinese() {
  if (typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('zh')) return true;
  return typeof location !== 'undefined' && new URLSearchParams(location.search).get('lang') === 'zh';
}

/**
 * Append the optional recipient-only sparkle after an opened letter.
 * Returns a small disposer so the host screen can tear it down with the rest
 * of its dynamic listeners. A `none` shape (or an invalid recipient) is a
 * deliberate no-op.
 */
export function attachSurprise(letterElement, card = {}) {
  if (!letterElement || letterElement.nodeType !== 1 || !letterElement.parentNode) return null;
  const href = surpriseURL(card);
  if (!href) return null;

  installStyles();
  const name = typeof card.to === 'string' ? card.to.trim().slice(0, 48) : '';
  let invite = letterElement.nextElementSibling;
  if (!invite?.matches('.recipient-surprise')) {
    invite = document.createElement('p');
    invite.className = 'recipient-surprise';
    letterElement.after(invite);
  }
  invite.dataset.shape = normalizeShape(card.shape);

  let link = invite.querySelector('a');
  if (!link) {
    link = document.createElement('a');
    link.className = 'recipient-surprise-link';
    link.href = href;
    link.innerHTML = '<span class="sparkle" aria-hidden="true">✦</span><span></span>';
    invite.append(link);
  } else link.href = href;
  const text = link.lastElementChild;
  function render() {
    const zh = chinese();
    const label = zh ? `给 ${name} 一束小小的光` : `A little light for ${name}`;
    text.textContent = label;
    // The greeting app can switch languages in place. Rebuild the target so
    // the standalone page opens in the same language as the letter.
    link.href = surpriseURL(card) || href;
    link.setAttribute('aria-label', label);
    link.lang = zh ? 'zh-Hans' : 'en';
  }
  render();
  const update = () => render();
  window.addEventListener('greeting-language', update);
  return () => {
    window.removeEventListener('greeting-language', update);
    invite.remove();
  };
}
