import test from 'node:test';
import assert from 'node:assert/strict';
import { createUpstreamGate } from '../src/upstream-gate.mjs';
import { classifyCoverage } from '../src/coverage.mjs';
import { parseMinor, summarizeLedger } from '../src/ledger.mjs';

const row = { id: 'fixture-record-a', recipientId: 'fixture-recipient', cycle: 2026, amountMinor: 3000 };
const classify = (rows, complete = true) => classifyCoverage({ rows, expectedRecipient: 'fixture-recipient', cycle: 2026, complete });

test('demo interfaces accept synthetic coverage and compact monthly reports', () => {
  assert.deepEqual(classifyCoverage({ rows: [{ id: 'fixture-1', recipientId: 'C00000001', cycle: 2026, amountMinor: 1200, memo: false }], expectedRecipient: 'C00000001', cycle: 2026, complete: true }), { status: 'reported', included: 1, totalMinor: 1200 });
  const report = { id: 'month-1', minor: 3000, currency: 'USD', reversed: false };
  const summary = reports => summarizeLedger({ monthlyMinor: 3000, reports });
  assert.deepEqual(summary([report]), { completedMinor: 3000, annualizedMinor: 36000 });
  assert.equal(summary([report, { ...report, id: 'month-2' }]).completedMinor, 6000);
  assert.equal(summary([{ ...report, reversed: true }]).completedMinor, 0);
  assert.throws(() => summary([report, report]));
  assert.throws(() => summary([{ ...report, currency: 'EUR' }]));
  assert.throws(() => summary([{ ...report, reversed: 'false' }]));
});

test('coverage verifies identity and cycle, excludes memos and duplicates', () => {
  assert.deepEqual(classify([row, { ...row }, { ...row, id: 'fixture-memo', memo: true }]), { status: 'reported', included: 1, totalMinor: 3000 });
  for (const changed of [{ recipientId: 'fixture-other' }, { cycle: 2024 }, { amountMinor: NaN }, { id: '' }]) {
    assert.deepEqual(classify([{ ...row, ...changed }]), { status: 'unknown', included: 0, totalMinor: null });
  }
});

test('absence requires complete coverage, while partial positive evidence is reported', () => {
  assert.equal(classify([]).status, 'none-reported');
  assert.deepEqual(classify([], false), { status: 'unknown', included: 0, totalMinor: null });
  assert.equal(classify([row], false).status, 'reported');
  assert.equal(classify([{ ...row, amountMinor: 0 }]).totalMinor, 0);
  assert.equal(classify(null).status, 'unknown');
  assert.equal(classify([{ ...row, amountMinor: 0 }, { ...row, amountMinor: -1 }]).status, 'unknown');
});

const completion = (id, period, extra = {}) => ({ id, period, type: 'completed', minor: 3000, ...extra });
const reports = [completion('fixture-a', '2026-01'), completion('fixture-b', '2026-02')];
const summarize = events => summarizeLedger({ monthlyMinor: parseMinor('$30 monthly'), reports: events });

test('integer parsing separates two completed periods from annual scenario', () => {
  assert.equal(parseMinor('$30monthly'), 3000);
  assert.equal(parseMinor('0.29'), 29);
  assert.deepEqual(summarize(reports), { completedMinor: 6000, annualizedMinor: 36000 });
  for (const input of ['-1', '1.001', '$30 weekly', '1e3', '', '900719925474099.99']) assert.throws(() => parseMinor(input));
});

test('reversals remove completions and permit corrected periods', () => {
  const reversed = [...reports, { id: 'fixture-r', type: 'reversed', target: 'fixture-a' }];
  assert.equal(summarize(reversed).completedMinor, 3000);
  assert.equal(summarize([...reversed, completion('fixture-c', '2026-01')]).completedMinor, 6000);
  assert.throws(() => summarize([...reversed, { id: 'fixture-r2', type: 'reversed', target: 'fixture-a' }]));
  assert.throws(() => summarize([{ id: 'fixture-r', type: 'reversed', target: 'fixture-missing' }]));
});

test('ledger rejects mixed currencies, duplicate IDs or periods and unsafe totals', () => {
  assert.throws(() => summarize([completion('fixture-a', '2026-01', { currency: 'EUR' })]));
  assert.throws(() => summarize([reports[0], reports[0]]));
  assert.throws(() => summarize([reports[0], completion('fixture-c', '2026-01')]));
  assert.throws(() => summarizeLedger({ monthlyMinor: Number.MAX_SAFE_INTEGER, reports: [] }));
  assert.throws(() => summarize([completion('fixture-a', '2026-13')]));
});

test('shared 429 cooldown rejects queued and new work without calling it', async () => {
  let time = 1000, calls = 0;
  const gate = createUpstreamGate({ now: () => time });
  const first = gate.run(async () => ({ status: 429, headers: { get: () => '2' } }));
  const queued = gate.run(async () => { calls++; return { status: 200 }; });
  await assert.rejects(first, { code: 'COOLDOWN', retryAt: 3000 });
  await assert.rejects(queued, { code: 'COOLDOWN' });
  await assert.rejects(gate.run(() => { calls++; }), { code: 'COOLDOWN' });
  assert.equal(calls, 0);
  time = 3000;
  assert.equal((await gate.run(async () => ({ status: 200 }))).status, 200);
  assert.equal(gate.snapshot().pending, 0);
});

test('gate bounds pending work, serializes and recovers after rejection', async () => {
  let release;
  const gate = createUpstreamGate({ maxPending: 1 });
  const active = gate.run(() => new Promise(resolve => { release = resolve; }));
  await assert.rejects(gate.run(() => {}), { code: 'QUEUE_FULL' });
  release({ status: 200 });
  await active;
  await assert.rejects(gate.run(async () => { throw new Error('Synthetic failure'); }));
  assert.equal((await gate.run(async () => ({ status: 200 }))).status, 200);
});

test('injected clock controls spacing and HTTP-date cooldown', async () => {
  let time = 0;
  const sleeps = [];
  const gate = createUpstreamGate({ now: () => time, spacing: 50, sleep: async ms => { sleeps.push(ms); time += ms; } });
  await gate.run(async () => ({ status: 200 }));
  await gate.run(async () => ({ status: 200 }));
  assert.deepEqual(sleeps, [50]);
  await assert.rejects(gate.run(async () => ({ status: 429, headers: { get: () => new Date(5000).toUTCString() }, body: { cancel: async () => { throw new Error('Synthetic cleanup failure'); } } })), { code: 'COOLDOWN', retryAt: 5000 });
});

test('invalid retry hint uses fallback and invalid gate bounds are rejected', async () => {
  const gate = createUpstreamGate({ now: () => 0, cooldownMs: 2000 });
  await assert.rejects(gate.run(async () => ({ status: 429, headers: { get: () => 'invalid' } })), { retryAt: 2000 });
  assert.throws(() => createUpstreamGate({ maxPending: 0 }));
});
