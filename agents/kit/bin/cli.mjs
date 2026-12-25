#!/usr/bin/env node
/**
 * Local batch CLI for portable greeting links.
 *
 * The only normal output is the caller-requested JSON array of links. There is
 * no network client and no channel sender in this file. Optional history is a
 * salted digest list and is only read or written when both opt-in flags are
 * present.
 *
 * Copyright (c) 2026 Wei. SPDX-License-Identifier: MIT
 */

import {createHash, randomBytes} from 'node:crypto';
import {constants, realpathSync} from 'node:fs';
import {lstat, open, rename, unlink} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createLink, shapes} from '../../../portable.js';

const MAX_INPUT_BYTES = 256 * 1024;
const MAX_HISTORY_BYTES = 2 * 1024 * 1024;

class KitInputError extends TypeError {
  constructor(code, message) {
    super(message);
    this.name = 'KitInputError';
    this.code = code;
  }
}

const USAGE = `Usage: node agents/kit/bin/cli.mjs [cards.json] [options]

Read a JSON array of 1-20 cards from cards.json or stdin and print a JSON array
of full greeting links. No message is sent. Options:
  --opt-in-history       explicitly allow local salted digest history
  --history PATH         read/write that .json history file (requires opt-in)
  --dedupe               omit cards already in the opted-in history
  --help                 show this text
`;

export function parseArgs(argv) {
  let inputPath;
  let historyPath;
  let optInHistory = false;
  let dedupe = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') return {help: true};
    if (arg === '--opt-in-history') {
      optInHistory = true;
      continue;
    }
    if (arg === '--dedupe') {
      dedupe = true;
      continue;
    }
    if (arg === '--history') {
      historyPath = argv[++index];
      if (!historyPath || historyPath.startsWith('-')) {
        throw new KitInputError('invalid-history-path', 'history path is required');
      }
      continue;
    }
    if (arg.startsWith('-')) throw new KitInputError('unknown-option', 'unknown CLI option');
    if (inputPath !== undefined) throw new KitInputError('too-many-inputs', 'only one input file may be supplied');
    inputPath = arg;
  }
  if ((historyPath !== undefined || dedupe) && !optInHistory) {
    throw new KitInputError('history-opt-in-required', 'local history requires --opt-in-history');
  }
  if (optInHistory && historyPath === undefined) {
    throw new KitInputError('history-path-required', '--history PATH is required with --opt-in-history');
  }
  if (historyPath !== undefined && (!historyPath.toLowerCase().endsWith('.json') || historyPath.includes('\u0000'))) {
    throw new KitInputError('invalid-history-path', 'history path must end with .json');
  }
  return {help: false, inputPath, historyPath, optInHistory, dedupe};
}

async function readBoundedFile(filePath, maxBytes, code) {
  const noFollow = constants.O_NOFOLLOW ?? 0;
  const handle = await open(filePath, constants.O_RDONLY | noFollow);
  try {
    const info = await handle.stat();
    if (!info.isFile()) throw new KitInputError(code, 'target must be a regular file');
    if (info.size > maxBytes) throw new KitInputError('input-too-large', 'input exceeds maximum size');
    const buffer = Buffer.alloc(info.size);
    let offset = 0;
    while (offset < info.size) {
      const {bytesRead} = await handle.read(buffer, offset, info.size - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    const extra = Buffer.alloc(1);
    const {bytesRead: more} = await handle.read(extra, 0, 1, offset);
    if (more > 0) throw new KitInputError('input-too-large', 'input exceeds maximum size');
    return buffer.subarray(0, offset).toString('utf8');
  } finally {
    await handle.close();
  }
}

async function readInput(inputPath) {
  if (inputPath !== undefined) return readBoundedFile(inputPath, MAX_INPUT_BYTES, 'invalid-input');
  const chunks = [];
  let total = 0;
  for await (const chunk of process.stdin) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.byteLength;
    if (total > MAX_INPUT_BYTES) {
      throw new KitInputError('input-too-large', 'input exceeds maximum size');
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new KitInputError('invalid-json', 'input is not valid JSON');
  }
}

function validatePlace(place, path, code) {
  if (!place || typeof place !== 'object' || Array.isArray(place) ||
      typeof place.label !== 'string' || !place.label.trim() || place.label.trim().length > 80 ||
      !Number.isFinite(place.lat) || Math.abs(place.lat) > 90 ||
      !Number.isFinite(place.lon) || Math.abs(place.lon) > 180 ||
      (place.id !== undefined && (!Number.isSafeInteger(place.id) || place.id <= 0))) {
    throw new KitInputError(code, `${path} is invalid`);
  }
  return {
    label: place.label.trim(),
    lat: place.lat,
    lon: place.lon,
    ...(place.id === undefined ? {} : {id: place.id})
  };
}

function validateCard(card, index) {
  const path = `cards[${index}]`;
  if (!card || typeof card !== 'object' || Array.isArray(card)) {
    throw new KitInputError('invalid-card', `${path} must be an object`);
  }
  if (typeof card.to !== 'string' || !card.to.trim() || card.to.trim().length > 48) {
    throw new KitInputError('invalid-to', `${path}.to is required and must be at most 48 characters`);
  }
  if (typeof card.note !== 'string' || !card.note.trim() || card.note.trim().length > 500) {
    throw new KitInputError('invalid-note', `${path}.note is required and must be at most 500 characters`);
  }
  const shape = card.shape === undefined ? 'star' : card.shape;
  if (!shapes.includes(shape)) throw new KitInputError('invalid-shape', `${path}.shape is not supported`);
  if (card.lang !== 'en' && card.lang !== 'zh') throw new KitInputError('invalid-language', `${path}.lang must be en or zh`);
  if (card.personalOrigin !== undefined && typeof card.personalOrigin !== 'boolean') {
    throw new KitInputError('invalid-personal-origin', `${path}.personalOrigin must be boolean`);
  }
  const destination = card.destination === undefined ? undefined : validatePlace(card.destination, `${path}.destination`, 'invalid-destination');
  const from = card.from === undefined ? undefined : validatePlace(card.from, `${path}.from`, 'invalid-from');
  return {
    to: card.to.trim(),
    note: card.note.trim(),
    shape,
    lang: card.lang,
    ...(from === undefined ? {} : {
      from,
      ...(card.personalOrigin === false ? {} : {personalOrigin: true})
    }),
    ...(destination === undefined ? {} : {destination})
  };
}

function validateBatch(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 20) {
    throw new KitInputError('invalid-batch-size', 'input must be a JSON array with 1 to 20 cards');
  }
  return value.map(validateCard);
}

function digestFor(salt, card) {
  return createHash('sha256')
    .update(salt, 'utf8')
    .update('\u0000', 'utf8')
    .update(JSON.stringify(card), 'utf8')
    .digest('hex');
}

async function assertSafeHistoryTarget(historyPath) {
  const parentInfo = await lstat(dirname(historyPath)).catch(() => null);
  if (!parentInfo || parentInfo.isSymbolicLink() || !parentInfo.isDirectory()) {
    throw new KitInputError('invalid-history-path', 'history directory must be a real directory');
  }
  try {
    const info = await lstat(historyPath);
    if (info.isSymbolicLink() || !info.isFile()) {
      throw new KitInputError('invalid-history-path', 'history path must be a regular file');
    }
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    if (error instanceof KitInputError) throw error;
    throw new KitInputError('invalid-history-path', 'history path could not be inspected');
  }
}

async function readHistory(historyPath) {
  const exists = await assertSafeHistoryTarget(historyPath);
  if (!exists) return {version: 1, salt: randomBytes(16).toString('hex'), digests: []};
  try {
    const text = await readBoundedFile(historyPath, MAX_HISTORY_BYTES, 'invalid-history-path');
    const parsed = JSON.parse(text);
    if (parsed?.version !== 1 || typeof parsed.salt !== 'string' || !/^[a-f0-9]{32,64}$/u.test(parsed.salt) ||
        !Array.isArray(parsed.digests) ||
        !parsed.digests.every(digest => typeof digest === 'string' && /^[a-f0-9]{64}$/u.test(digest))) {
      throw new KitInputError('invalid-history', 'history file has an unsupported format');
    }
    return {version: 1, salt: parsed.salt, digests: [...new Set(parsed.digests)]};
  } catch (error) {
    if (error?.code === 'ELOOP') throw new KitInputError('invalid-history-path', 'history path cannot be a symlink');
    if (error instanceof KitInputError) throw error;
    throw new KitInputError('invalid-history', 'history file could not be read');
  }
}

async function writeHistory(historyPath, history) {
  await assertSafeHistoryTarget(historyPath);
  // Deliberately never write cards, notes, contact names, URLs, or timestamps.
  const payload = JSON.stringify({
    version: 1,
    salt: history.salt,
    digests: [...new Set(history.digests)].slice(-10_000)
  }) + '\n';
  const tempPath = join(dirname(historyPath), `.oms-history-${process.pid}-${randomBytes(8).toString('hex')}.tmp`);
  const noFollow = constants.O_NOFOLLOW ?? 0;
  let handle;
  try {
    handle = await open(tempPath, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | noFollow, 0o600);
    await handle.chmod(0o600);
    await handle.writeFile(payload, 'utf8');
    await handle.close();
    handle = null;
    await assertSafeHistoryTarget(historyPath);
    await rename(tempPath, historyPath);
  } catch (error) {
    if (handle) await handle.close().catch(() => {});
    await unlink(tempPath).catch(() => {});
    if (error instanceof KitInputError) throw error;
    throw new KitInputError('history-write-failed', 'history file could not be written');
  }
}

function errorCode(error) {
  return typeof error?.code === 'string' ? error.code : 'kit-error';
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    process.stdout.write(USAGE);
    return;
  }
  const raw = parseJson(await readInput(options.inputPath));
  const cards = validateBatch(raw);
  let selected = cards;
  let history;
  if (options.optInHistory) {
    history = await readHistory(options.historyPath);
    const unseen = cards.filter(card => !history.digests.includes(digestFor(history.salt, card)));
    selected = options.dedupe ? unseen : cards;
    history.digests.push(...unseen.map(card => digestFor(history.salt, card)));
    await writeHistory(options.historyPath, history);
  }
  const links = [];
  for (const card of selected) links.push(await createLink(card));
  process.stdout.write(JSON.stringify(links) + '\n');
}

let invokedPath;
try {
  invokedPath = process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href;
} catch {
  invokedPath = process.argv[1] && pathToFileURL(process.argv[1]).href;
}
if (invokedPath === import.meta.url) {
  main().catch(error => {
    // Do not echo input, message content, or links in failures.
    process.stderr.write(JSON.stringify({error: errorCode(error)}) + '\n');
    process.exitCode = 1;
  });
}
