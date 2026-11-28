// Rows: { id, recipientId, cycle, amountMinor, memo? }. IDs are exact matches.
// totalMinor is null when absence is unverified; a partial observed sum is not a cycle total.
export function classifyCoverage({ rows, expectedRecipient, cycle, complete }) {
  if (!Array.isArray(rows) || typeof expectedRecipient !== 'string' || !expectedRecipient || !Number.isInteger(cycle)) {
    return { status: 'unknown', included: 0, totalMinor: null };
  }
  let verified = complete === true, total = 0;
  const seen = new Map();
  for (const row of rows) {
    if (row?.memo === true || row?.memo === 'true' || row?.memo === 't') continue;
    if (!row || row.recipientId !== expectedRecipient || row.cycle !== cycle || typeof row.id !== 'string' || !row.id || !Number.isSafeInteger(row.amountMinor)) {
      verified = false;
      continue;
    }
    if (seen.has(row.id)) {
      if (seen.get(row.id) !== row.amountMinor) verified = false;
      continue;
    }
    seen.set(row.id, row.amountMinor);
    total += row.amountMinor;
    if (!Number.isSafeInteger(total)) throw new RangeError('Total exceeds safe integer range');
  }
  const positive = [...seen.values()].some(value => value > 0);
  const status = positive ? 'reported' : verified ? 'none-reported' : 'unknown';
  return { status, included: seen.size, totalMinor: status === 'unknown' ? null : total };
}
