/**
 * BTC Ledger: moving-average crossover with position sizing.
 *
 * Strategy:
 * - Track a 4-candle moving average of the close price per asset
 * - Buy 20% when close crosses BELOW the MA (oversold) and not held
 * - Sell 100% when close crosses ABOVE the MA (overbought) and held
 * - The MA smooths out noise and identifies true mean-reversion opportunities
 *
 * Protocol: one JSON candle line in, one JSON decision out, in lockstep.
 */

const STEP_MS = 15 * 60_000;
const BUY_PCT = 20;
const SELL_PCT = 100;
const MA_WINDOW = 128;
const HOLD = { action: 'hold' } as const;

interface AssetView {
  held: boolean;
  pending: { side: 'buy' | 'sell'; t: number } | null;
  closes: bigint[];
  prevBelowMA: boolean;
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

  const a = asset as string;
  let v = views.get(a);
  if (v === undefined) views.set(a, (v = { held: false, pending: null, closes: [], prevBelowMA: false }));

  // Check if pending order filled
  if (v.pending !== null && (t as number) === v.pending.t + STEP_MS) {
    v.held = v.pending.side === 'buy';
  }
  v.pending = null;

  const k = BigInt(close);

  // Update moving average
  v.closes.push(k);
  if (v.closes.length > MA_WINDOW) v.closes.shift();

  // Compute MA (need at least 2 candles for a meaningful cross)
  let belowMA = false;
  if (v.closes.length >= 2) {
    let sum = BigInt(0);
    for (const cl of v.closes) sum += cl;
    const ma = sum / BigInt(v.closes.length);
    belowMA = k < ma;
  }

  // Detect cross: was above MA, now below → buy (oversold)
  // Was below MA, now above → sell (overbought)
  if (belowMA && !v.prevBelowMA && !v.held) {
    v.pending = { side: 'buy', t: t as number };
    v.prevBelowMA = belowMA;
    return { action: 'buy', pct: BUY_PCT };
  }
  if (!belowMA && v.prevBelowMA && v.held) {
    v.pending = { side: 'sell', t: t as number };
    v.prevBelowMA = belowMA;
    return { action: 'sell', pct: SELL_PCT };
  }

  v.prevBelowMA = belowMA;
  return HOLD;
}

for await (const line of stdinLines()) {
  if (!process.stdout.write(`${JSON.stringify(decide(line))}\n`)) {
    await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
  }
}
