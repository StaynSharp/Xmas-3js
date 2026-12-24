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
import {realpathSync} from 'node:fs';
import {readFile, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createLink, shapes} from '../../../portable.js';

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
  --history PATH         read/write that history file (requires opt-in)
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
      if (!historyPath || historyPath.startsWith('-')) throw new KitInputError('invalid-history-path', 'history path is required');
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
  return {help: false, inputPath, historyPath, optInHistory, dedupe};
}

async function readInput(inputPath) {
  if (inputPath !== undefined) return readFile(inputPath, 'utf8');
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return chunks.join('');
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new KitInputError('invalid-json', 'input is not valid JSON');
  }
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
  if (card.destination !== undefined) {
    const destination = card.destination;
    if (!destination || typeof destination !== 'object' || Array.isArray(destination) ||
        typeof destination.label !== 'string' || !destination.label.trim() || destination.label.trim().length > 80 ||
        !Number.isFinite(destination.lat) || Math.abs(destination.lat) > 90 ||
        !Number.isFinite(destination.lon) || Math.abs(destination.lon) > 180 ||
        (destination.id !== undefined && (!Number.isSafeInteger(destination.id) || destination.id <= 0))) {
      throw new KitInputError('invalid-destination', `${path}.destination is invalid`);
    }
  }
  return {
    to: card.to.trim(),
    note: card.note.trim(),
    shape,
    lang: card.lang,
    ...(card.destination === undefined ? {} : {
      destination: {
        label: card.destination.label.trim(),
        lat: card.destination.lat,
        lon: card.destination.lon,
        ...(card.destination.id === undefined ? {} : {id: card.destination.id})
      }
    })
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

async function readHistory(historyPath) {
  try {
    const parsed = JSON.parse(await readFile(historyPath, 'utf8'));
    if (parsed?.version !== 1 || typeof parsed.salt !== 'string' || !Array.isArray(parsed.digests) ||
        !parsed.digests.every(digest => typeof digest === 'string' && /^[a-f0-9]{64}$/u.test(digest))) {
      throw new KitInputError('invalid-history', 'history file has an unsupported format');
    }
    return {version: 1, salt: parsed.salt, digests: [...new Set(parsed.digests)]};
  } catch (error) {
    if (error?.code === 'ENOENT') return {version: 1, salt: randomBytes(16).toString('hex'), digests: []};
    if (error instanceof KitInputError) throw error;
    throw new KitInputError('invalid-history', 'history file could not be read');
  }
}

async function writeHistory(historyPath, history) {
  // Deliberately never write cards, notes, contact names, URLs, or timestamps.
  await writeFile(historyPath, JSON.stringify({
    version: 1,
    salt: history.salt,
    digests: [...new Set(history.digests)].slice(-10_000)
  }) + '\n', {encoding: 'utf8', mode: 0o600});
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
