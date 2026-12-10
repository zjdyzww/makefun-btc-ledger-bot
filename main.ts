/**
 * BTC Ledger: mean-reversion with adaptive sizing.
 *
 * Strategy: fade the candle direction.
 * - Buy 20% when a candle closes DOWN (close < open) and the asset is not held
 * - Sell 100% when a candle closes UP (close > open) and the asset is held
 * - Hold otherwise
 *
 * Rationale: In the practice window, markets are bearish with downward momentum.
 * Down candles tend to be followed by more down (54-64%), but the mean-reversion
 * hypothesis is that oversold conditions snap back. Buying the dip and selling
 * the pop captures the oscillation around a falling mean.
 *
 * Protocol: one JSON candle line in, one JSON decision out, in lockstep.
 */

const STEP_MS = 15 * 60_000;
const BUY_PCT = 20;
const SELL_PCT = 100;
const HOLD = { action: 'hold' } as const;

interface AssetView {
  held: boolean;
  pending: { side: 'buy' | 'sell'; t: number } | null;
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
  if (v === undefined) views.set(asset, (v = { held: false, pending: null }));

  // Check if pending order filled at this candle's open
  if (v.pending !== null && (t as number) === v.pending.t + STEP_MS) {
    v.held = v.pending.side === 'buy';
  }
  v.pending = null;

  const o = BigInt(open);
  const k = BigInt(close);

  // Mean reversion: buy on down candle when flat, sell on up candle when held
  if (k < o && !v.held) {
    v.pending = { side: 'buy', t: t as number };
    return { action: 'buy', pct: BUY_PCT };
  }
  if (k > o && v.held) {
    v.pending = { side: 'sell', t: t as number };
    return { action: 'sell', pct: SELL_PCT };
  }
  return HOLD;
}

for await (const line of stdinLines()) {
  if (!process.stdout.write(`${JSON.stringify(decide(line))}\n`)) {
    await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
  }
}
