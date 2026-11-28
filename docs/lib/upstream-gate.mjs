// Share one instance per upstream quota. Callbacks are serialized, never retried.
export function createUpstreamGate({ now = Date.now, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)), spacing = 0, maxPending = 8, cooldownMs = 1000 } = {}) {
  if (!Number.isInteger(maxPending) || maxPending < 1 || !Number.isFinite(spacing) || spacing < 0 || !Number.isFinite(cooldownMs) || cooldownMs < 1) throw new TypeError('Invalid gate settings');
  let tail = Promise.resolve(), pending = 0, until = 0, nextStart = 0;
  const unavailable = code => Object.assign(new Error(code), { code, retryAt: until });
  async function run(send) {
    if (until > now()) throw unavailable('COOLDOWN');
    if (pending >= maxPending) throw unavailable('QUEUE_FULL');
    pending++;
    const task = tail.then(async () => {
      if (until > now()) throw unavailable('COOLDOWN');
      while (nextStart > now()) {
        await sleep(nextStart - now());
        if (until > now()) throw unavailable('COOLDOWN');
      }
      nextStart = now() + spacing;
      const response = await send();
      if (response.status === 429) {
        const hint = response.headers?.get('retry-after')?.trim();
        const deadline = hint && /^\d+(?:\.\d+)?$/.test(hint) ? now() + Number(hint) * 1000 : Date.parse(hint);
        until = Math.max(until, now() + cooldownMs, Number.isFinite(deadline) ? deadline : 0);
        // Cleanup failure must not obscure the shared cooldown.
        try { await response.body?.cancel(); } catch { /* Best-effort cleanup. */ }
        throw unavailable('COOLDOWN');
      }
      return response;
    });
    tail = task.catch(() => {});
    try { return await task; } finally { pending--; }
  }
  return { run, snapshot: () => ({ pending, retryAt: until }) };
}
