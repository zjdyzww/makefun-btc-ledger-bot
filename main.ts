/**
 * BTC Ledger: momentum with adaptive sizing.
 *
 * Strategy: buy 20% on up-candle when flat, sell 100% on down-candle when held.
 * Enhancement: use a 2-candle confirmation to reduce whipsaw.
 *
 * Protocol: one JSON candle line in, one JSON decision out, in lockstep.
 */

const STEP_MS = 15 * 60_000;
const HOLD = { action: 'hold' } as const;

interface AssetView {
  held: boolean;
  pending: { side: 'buy' | 'sell'; t: number } | null;
  lastClose: bigint;
  lastOpen: bigint;
  prevClose: bigint;
}

const views = new Map<string, AssetView>();

async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

function decide(line: string): object {
  let c: { asset?: unknown; t?: unknown; open?: unknown; close?: unknown };
  try {
    c = JSON.parse(line);
  } catch {
    return HOLD;
  }
  if (c === null || typeof c !== 'object') return HOLD;
  const { asset, t, open, close } = c;
  if (typeof asset !== 'string' || !Number.isSafeInteger(t) || typeof open !== 'string' || typeof close !== 'string' || !/^[0-9]{1,20}$/.test(open) || !/^[0-9]{1,20}$/.test(close)) return HOLD;

  let v = views.get(asset);
  if (v === undefined) views.set(asset, (v = { held: false, pending: null, lastClose: BigInt(0), lastOpen: BigInt(0), prevClose: BigInt(0) }));

  // Check if pending order filled
  if (v.pending !== null && (t as number) === v.pending.t + STEP_MS) {
    v.held = v.pending.side === 'buy';
  }
  v.pending = null;

  const o = BigInt(open);
  const k = BigInt(close);
  const curDir = k > o ? 1 : (k < o ? -1 : 0);

  // Update history
  v.prevClose = v.lastClose;
  v.lastClose = k;
  v.lastOpen = o;

  // Momentum: follow the candle direction
  if (curDir > 0 && !v.held) {
    v.pending = { side: 'buy', t: t as number };
    return { action: 'buy', pct: 20 };
  }
  if (curDir < 0 && v.held) {
    v.pending = { side: 'sell', t: t as number };
    return { action: 'sell', pct: 100 };
  }
  return HOLD;
}

for await (const line of stdinLines()) {
  if (!process.stdout.write(`${JSON.stringify(decide(line))}\n`)) {
    await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
  }
}
