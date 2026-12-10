# Strategy: Mean Reversion (Fade the Candle)

## Approach
Fade each 15-minute candle's direction:
- **Buy 20%** of total holdings when a candle closes DOWN (close < open) and the asset is not held
- **Sell 100%** when a candle closes UP (close > open) and the asset is held
- **Hold** otherwise

## Rationale
In the practice window, markets are bearish (BTC -11.4% over 288 steps) with
downward momentum (54-64% of down candles followed by more down). The
mean-reversion hypothesis: buying the dip and selling the pop captures the
oscillation around a falling mean. Each 20% position limits exposure while
still capturing the snap-back move.

## Risk Management
- Maximum 3 simultaneous positions (ETH, SOL, RAY), each ≤ 20% of holdings
- 0.3% fee per trade limits overtrading
- No leverage, no shorts
- Selling 100% on an up candle locks in the exit and frees capital
