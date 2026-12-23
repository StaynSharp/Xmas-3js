/**
 * Capability discovery and delivery planning only.
 *
 * The helpers consume an explicitly supplied capability snapshot. They do not
 * call MCP, Hermes, OpenClaw, or any messaging service, and deliberately have
 * no send operation. A plan contains links in memory for a human review; do
 * not persist or log the plan.
 *
 * Copyright (c) 2026 Wei. SPDX-License-Identifier: MIT
 */

export const DELIVERY_CHANNELS = Object.freeze([
  'feishu', 'lark', 'email', 'whatsapp', 'telegram', 'slack', 'sms'
]);
export const DELIVERY_RUNTIMES = Object.freeze(['hermes', 'openclaw']);
const CHANNEL_ALIAS = Object.freeze({feishu: 'lark', lark: 'feishu'});

export class DeliveryInputError extends TypeError {
  constructor(code, message) {
    super(message);
    this.name = 'DeliveryInputError';
    this.code = code;
  }
}

function fail(code, message) {
  throw new DeliveryInputError(code, message);
}

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function strings(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim().toLowerCase()))]
    : [];
}

function channelNames(value) {
  return strings(value).filter(channel => DELIVERY_CHANNELS.includes(channel));
}

function explicitSendable(source, channel) {
  if (!record(source)) return false;
  const values = [channel, CHANNEL_ALIAS[channel]].filter(Boolean);
  if (record(source.canDeliver)) return values.some(name => source.canDeliver[name] === true);
  if (record(source.send)) return values.some(name => source.send[name] === true);
  if (Array.isArray(source.send)) return values.some(name => source.send.includes(name));
  return false;
}

/**
 * Describe only capabilities the caller explicitly supplied. Tool names do
 * not imply sending authority; `canDeliver` or `send` must name a channel.
 */
export function discoverCapabilities(snapshot = {}) {
  if (!record(snapshot)) fail('invalid-capabilities', 'capability snapshot must be an object');
  const runtimes = {};
  const channels = Object.fromEntries(DELIVERY_CHANNELS.map(channel => [channel, {
    observed: false, sources: [], sendable: false
  }]));
  for (const runtime of DELIVERY_RUNTIMES) {
    const source = record(snapshot[runtime]) ? snapshot[runtime] : {};
    const observed = Object.hasOwn(snapshot, runtime);
    const declared = channelNames(source.channels);
    const declaredWithAliases = [...new Set(declared.flatMap(channel => [channel, CHANNEL_ALIAS[channel]].filter(Boolean)))];
    const tools = strings(source.tools).sort();
    const sendable = {};
    for (const channel of DELIVERY_CHANNELS) {
      const seen = declaredWithAliases.includes(channel);
      sendable[channel] = seen && explicitSendable(source, channel);
      if (seen && observed) {
        channels[channel].observed = true;
        channels[channel].sources.push(runtime);
      }
    }
    runtimes[runtime] = {
      observed,
      tools,
      channels: [...new Set(declaredWithAliases)].sort(),
      sendable
    };
  }
  for (const channel of DELIVERY_CHANNELS) {
    channels[channel].sources = [...new Set(channels[channel].sources)].sort();
    channels[channel].sendable = DELIVERY_RUNTIMES.some(runtime => runtimes[runtime].sendable[channel]);
  }
  return {runtimes, channels};
}

function fullGreetingLink(value, index) {
  if (typeof value !== 'string' || !value) fail('invalid-link', `links[${index}] must be a URL`);
  let url;
  try {
    url = new URL(value);
  } catch {
    fail('invalid-link', `links[${index}] must be a URL`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || !/^#(?:gift(?:64)?|w)=/u.test(url.hash)) {
    fail('invalid-link', `links[${index}] must be a full greeting link`);
  }
  return url.href;
}

function approvalPhrase(count, channel) {
  return `APPROVE ${count} ${channel}`;
}

/**
 * Prepare a reviewable plan. The returned object is data only; no send method
 * exists in this kit. Every multi-link plan waits for a literal approval.
 */
export function planDelivery({links, channel, capabilities = {}, manualFirstConfirmed = false} = {}) {
  if (!Array.isArray(links) || links.length < 1 || links.length > 20) {
    fail('invalid-plan-size', 'links must contain between 1 and 20 items');
  }
  if (typeof channel !== 'string' || !DELIVERY_CHANNELS.includes(channel.trim().toLowerCase())) {
    fail('unsupported-channel', 'channel is not supported by this planner');
  }
  const requestedChannel = channel.trim().toLowerCase();
  const normalizedLinks = links.map(fullGreetingLink);
  const snapshot = record(capabilities.channels) ? capabilities : discoverCapabilities(capabilities);
  const capability = snapshot.channels?.[requestedChannel] || {observed: false, sources: [], sendable: false};
  const batch = normalizedLinks.length > 1;
  return {
    version: 1,
    channel: requestedChannel,
    count: normalizedLinks.length,
    links: normalizedLinks,
    capability: {
      observed: capability.observed === true,
      sources: Array.isArray(capability.sources) ? [...capability.sources] : [],
      sendable: capability.sendable === true
    },
    manualFirst: {required: true, confirmed: manualFirstConfirmed === true},
    batchApproval: {
      required: batch,
      granted: false,
      phrase: batch ? approvalPhrase(normalizedLinks.length, requestedChannel) : null
    },
    canSend: false,
    status: capability.sendable === true
      ? (batch ? 'awaiting-batch-approval' : 'manual-review-required')
      : 'blocked-capability-not-confirmed',
    next: capability.sendable === true
      ? (batch ? 'confirm-manual-first-then-approve-batch' : 'manually-review-and-send')
      : 'inspect-current-MCP-capabilities'
  };
}

/** Approve a batch after a human has completed and confirmed the first manual send. */
export function approveBatch(plan, confirmation = {}) {
  if (!record(plan) || plan.version !== 1 || !plan.batchApproval?.required) {
    fail('invalid-plan', 'only a pending batch plan can be approved');
  }
  if (plan.canSend !== false || plan.status !== 'awaiting-batch-approval') {
    fail('invalid-plan-state', 'plan is not awaiting batch approval');
  }
  const phrase = typeof confirmation === 'string' ? confirmation : confirmation.phrase;
  const manualFirstConfirmed = typeof confirmation === 'object' && confirmation.manualFirstConfirmed !== undefined
    ? confirmation.manualFirstConfirmed === true
    : plan.manualFirst?.confirmed === true;
  if (!manualFirstConfirmed || plan.manualFirst?.confirmed !== true) {
    fail('manual-first-required', 'confirm the first manual delivery before approving a batch');
  }
  if (phrase !== plan.batchApproval.phrase) fail('approval-mismatch', 'batch approval phrase does not match this plan');
  return {
    ...plan,
    manualFirst: {...plan.manualFirst, confirmed: true},
    batchApproval: {...plan.batchApproval, granted: true},
    status: 'approved-for-manual-delivery',
    next: 'manually-review-and-send-each-item',
    canSend: false
  };
}
