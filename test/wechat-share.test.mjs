import test from 'node:test';
import assert from 'node:assert/strict';
import {createLink, openLink} from '../portable.js';
import {makeLink, readLink} from '../greeting.js';
import {t} from '../i18n.js';

test('makeLink fallback handles custom cities without coordinates when createLink rejects', async () => {
  const card = {
    v: 1,
    to: '小雨',
    note: '圣诞快乐！',
    lang: 'zh',
    shape: 'star',
    destination: {label: 'Small Town'},
  };
  await assert.rejects(() => createLink(card, 'https://example.org/?lang=zh'));
  const fallback = makeLink(card, 'https://example.org/?lang=zh');
  const url = new URL(fallback);
  assert.equal(url.search, '?lang=zh');
  assert.match(url.hash, /^#gift64?=|^#gift=/);
  const restored = readLink(url.hash);
  assert.equal(restored.to, card.to);
  assert.equal(restored.note, card.note);
  assert.deepEqual(restored.destination, {label: 'Small Town'});
});

test('createLink works even if crypto.randomUUID is unavailable in older WebViews', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis.crypto, 'randomUUID');
  Object.defineProperty(globalThis.crypto, 'randomUUID', {value: undefined, configurable: true});
  try {
    const card = {
      v: 1,
      to: 'Nat',
      note: 'Merry Christmas!',
      lang: 'en',
      shape: 'heart',
      destination: {label: 'Kyoto, Japan', lat: 35.02, lon: 135.75},
    };
    const link = await createLink(card, 'https://example.org/?lang=en');
    const restored = await openLink(new URL(link).hash);
    assert.equal(restored.to, 'Nat');
    assert.equal(restored.note, 'Merry Christmas!');
    assert.equal(restored.shape, 'heart');
  } finally {
    if (descriptor) Object.defineProperty(globalThis.crypto, 'randomUUID', descriptor);
  }
});

test('WeChat share strings localize naturally in Chinese', () => {
  assert.equal(t('Copy link for WeChat', 'zh'), '复制链接发给微信好友');
  assert.equal(t('Link copied — paste it in a WeChat chat to send.', 'zh'), '链接已复制，回到微信聊天框粘贴发送即可。');
});
