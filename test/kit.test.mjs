import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createLink, openLink, shapes} from '../portable.js';
import {approveBatch, discoverCapabilities, planDelivery} from '../agents/kit/delivery.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLI = join(ROOT, 'agents/kit/bin/cli.mjs');
const sampleDestination = {label: 'Guangzhou', lat: 23.13, lon: 113.26, id: 123};

function runCli(args, input) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    input: JSON.stringify(input),
    encoding: 'utf8'
  });
}

test('portable links preserve all supported shapes, languages, and destinations', async () => {
  for (const shape of shapes) {
    for (const lang of ['en', 'zh']) {
      const card = {to: '小雨', note: '平安夜快乐！', shape, lang, destination: sampleDestination};
      const link = await createLink(card);
      const url = new URL(link);
      assert.equal(url.origin, 'https://xmas.staynsharp.com');
      assert.equal(url.searchParams.get('lang'), lang);
      assert.match(url.hash, /^#w=/u);
      const restored = await openLink(url.hash);
      assert.equal(restored.to, card.to);
      assert.equal(restored.note, card.note);
      assert.equal(restored.shape, shape);
      assert.deepEqual(restored.destination, sampleDestination);
    }
  }
});

test('CLI is a bounded local batch tool and calls createLink without sending', () => {
  const cards = [
    {to: 'Wei', note: 'Happy holidays', shape: 'star', lang: 'en'},
    {to: '小雨', note: '平安夜快乐', shape: 'snowflake', lang: 'zh', destination: sampleDestination}
  ];
  const result = runCli([], cards);
  assert.equal(result.status, 0, result.stderr);
  const links = JSON.parse(result.stdout);
  assert.equal(links.length, cards.length);
  for (const link of links) assert.match(link, /^https:\/\/xmas\.staynsharp\.com\/?\?lang=(?:en|zh)#w=/u);
  assert.equal(result.stderr, '');
});

test('CLI fails closed for invalid batches and history without explicit opt-in', () => {
  const invalid = runCli([], [{to: 'Wei', note: 'Hello', shape: 'wrong', lang: 'en'}]);
  assert.notEqual(invalid.status, 0);
  assert.equal(JSON.parse(invalid.stderr).error, 'invalid-shape');
  assert.doesNotMatch(invalid.stderr, /Hello|https?:/u);

  const history = runCli(['--history', '/private/tmp/not-authorized-history.json'], [
    {to: 'Wei', note: 'Hello', shape: 'none', lang: 'en'}
  ]);
  assert.notEqual(history.status, 0);
  assert.equal(JSON.parse(history.stderr).error, 'history-opt-in-required');
});

test('local anonymous dedup history is opt-in and stores no links or message text', () => {
  const directory = mkdtempSync(join(tmpdir(), 'oms-kit-'));
  const historyPath = join(directory, 'history.json');
  const card = {to: 'Wei', note: 'private note should not be stored', shape: 'heart', lang: 'en'};
  try {
    const first = runCli(['--opt-in-history', '--history', historyPath, '--dedupe'], [card]);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(JSON.parse(first.stdout).length, 1);
    const second = runCli(['--opt-in-history', '--history', historyPath, '--dedupe'], [card]);
    assert.equal(second.status, 0, second.stderr);
    assert.deepEqual(JSON.parse(second.stdout), []);
    const stored = readFileSync(historyPath, 'utf8');
    assert.doesNotMatch(stored, /private note|xmas\.staynsharp\.com|Wei/u);
    assert.match(stored, /"version":1/u);
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
});

test('capability discovery distinguishes observed tools from explicit send authority', async () => {
  const link = await createLink({to: 'Wei', note: 'Review me first', shape: 'tree', lang: 'en'});
  const capabilities = discoverCapabilities({
    hermes: {
      tools: ['mcp__hermes__feishu_send', 'mcp__hermes__email_draft'],
      channels: ['feishu', 'email'],
      canDeliver: {feishu: true}
    },
    openclaw: {
      tools: ['mcp__openclaw__whatsapp_send'],
      channels: ['whatsapp'],
      canDeliver: {whatsapp: true}
    }
  });
  assert.deepEqual(capabilities.channels.feishu.sources, ['hermes']);
  assert.equal(capabilities.channels.feishu.sendable, true);
  assert.equal(capabilities.channels.lark.sendable, true);
  assert.equal(capabilities.channels.email.observed, true);
  assert.equal(capabilities.channels.email.sendable, false);
  assert.equal(capabilities.channels.whatsapp.sendable, true);

  const plan = planDelivery({links: [link, link], channel: 'feishu', capabilities, manualFirstConfirmed: true});
  assert.equal(plan.status, 'awaiting-batch-approval');
  assert.equal(plan.canSend, false);
  assert.equal('send' in plan, false);
  assert.throws(() => approveBatch(plan, {manualFirstConfirmed: true, phrase: 'wrong'}), /approval phrase/u);
  const approved = approveBatch(plan, {manualFirstConfirmed: true, phrase: plan.batchApproval.phrase});
  assert.equal(approved.batchApproval.granted, true);
  assert.equal(approved.canSend, false);
});

/*
 * 210 synthetic safety cases: 70 valid bounded cards, 70 rejected input
 * boundaries, and 70 capability/approval plans. These exercise local
 * invariants only; they do not represent real recipients, channels, or send
 * success.
 */
const safetyCases = [
  ...Array.from({length: 70}, (_, index) => ({
    kind: 'valid-card',
    index,
    card: {
      to: `Synthetic ${index + 1}`,
      note: `Local safety case ${index + 1}`,
      shape: shapes[index % shapes.length],
      lang: index % 2 ? 'zh' : 'en',
      ...(index % 3 === 0 ? {destination: {label: `Place ${index + 1}`, lat: -60 + index, lon: -170 + index * 2}} : {})
    }
  })),
  ...Array.from({length: 70}, (_, index) => ({
    kind: 'invalid-card',
    index,
    card: index % 5 === 0
      ? {to: '', note: 'x', shape: 'none', lang: 'en'}
      : index % 5 === 1
        ? {to: 'x', note: 'x', shape: 'unsupported', lang: 'en'}
        : index % 5 === 2
          ? {to: 'x', note: 'x', shape: 'none', lang: 'fr'}
          : index % 5 === 3
            ? {to: 'x', note: 'x', shape: 'none', lang: 'en', destination: {label: 'bad', lat: 91, lon: 0}}
            : {to: 'x', note: 'x', shape: 'none', lang: 'en', destination: {label: 'bad', lat: 0, lon: 181}}
  })),
  ...Array.from({length: 70}, (_, index) => ({
    kind: 'blocked-plan',
    index,
    channel: ['feishu', 'lark', 'email', 'whatsapp', 'telegram', 'slack', 'sms'][index % 7]
  }))
];

test('210 synthetic safety cases keep validation, capability, and sending boundaries explicit', async () => {
  assert.equal(safetyCases.length, 210);
  const blockedCapabilities = discoverCapabilities({
    hermes: {tools: ['mcp__hermes__unknown'], channels: ['email']},
    openclaw: {tools: ['mcp__openclaw__unknown'], channels: ['whatsapp']}
  });
  for (const safetyCase of safetyCases) {
    if (safetyCase.kind === 'valid-card') {
      const link = await createLink(safetyCase.card);
      assert.match(link, /^https:\/\/xmas\.staynsharp\.com\/?\?lang=(?:en|zh)#w=/u);
      continue;
    }
    if (safetyCase.kind === 'invalid-card') {
      await assert.rejects(createLink(safetyCase.card));
      continue;
    }
    const link = await createLink({to: `Plan ${safetyCase.index}`, note: 'manual review', shape: 'none', lang: 'en'});
    const plan = planDelivery({links: [link], channel: safetyCase.channel, capabilities: blockedCapabilities});
    assert.equal(plan.canSend, false);
    assert.equal(plan.status, 'blocked-capability-not-confirmed');
  }
});
