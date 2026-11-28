const minor = value => {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Expected nonnegative integer minor units');
  return value;
};

// Accept dollar notation and an optional monthly suffix, not arbitrary currency text.
export function parseMinor(text) {
  if (typeof text !== 'string') throw new TypeError('Expected amount text');
  const match = text.trim().match(/^\$?(\d+)(?:\.(\d{1,2}))?\s*(?:monthly)?$/i);
  if (!match) throw new TypeError('Invalid amount');
  const value = BigInt(match[1]) * 100n + BigInt((match[2] || '').padEnd(2, '0'));
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Amount exceeds safe integer range');
  return Number(value);
}

// Ordered events: completed {id, period, minor, currency?}, reversed {id, target, currency?}.
// Compact reports: {id, minor, currency, reversed}; each ID identifies one period.
// Omitted currencies inherit the selected currency; explicit mismatches are rejected.
export function summarizeLedger({ monthlyMinor, reports, currency = 'USD' }) {
  minor(monthlyMinor);
  if (!/^[A-Z]{3}$/.test(currency) || !Array.isArray(reports)) throw new TypeError('Invalid ledger');
  const seen = new Map(), reversed = new Set();
  for (const input of reports) {
    let report = input;
    if (input && input.type === undefined) {
      if (typeof input.reversed !== 'boolean' || input.currency !== currency || minor(input.minor) === 0) throw new TypeError('Invalid compact report');
      report = { ...input, type: 'completed', period: input.id, compact: true };
    }
    if (!report || typeof report.id !== 'string' || !report.id || seen.has(report.id) || (report.currency !== undefined && report.currency !== currency)) throw new TypeError('Duplicate ID or currency mismatch');
    if (report.type === 'completed') {
      if ((!report.compact && !/^\d{4}-(0[1-9]|1[0-2])$/.test(report.period)) || minor(report.minor) === 0) throw new TypeError('Invalid completion');
      if (report.compact && report.reversed) reversed.add(report.id);
    } else if (report.type === 'reversed') {
      if (seen.get(report.target)?.type !== 'completed' || reversed.has(report.target)) throw new TypeError('Invalid reversal');
      reversed.add(report.target);
    } else throw new TypeError('Invalid event type');
    seen.set(report.id, report);
  }
  let completedMinor = 0;
  const periods = new Set();
  for (const report of seen.values()) {
    if (report.type !== 'completed' || reversed.has(report.id)) continue;
    if (periods.has(report.period)) throw new TypeError('Duplicate completed period');
    periods.add(report.period);
    completedMinor = minor(completedMinor + report.minor);
  }
  return { completedMinor, annualizedMinor: minor(monthlyMinor * 12) };
}
