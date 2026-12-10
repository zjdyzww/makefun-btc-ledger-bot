# Strategy: Candle Momentum

## Approach
Follow each 15-minute candle's direction:
- **Buy 20%** of total holdings when a candle closes up (close > open) and the asset is not held
- **Sell 100%** when a candle closes down (close < open) and the asset is held
- **Hold** otherwise

## Rationale
In a 15-minute timeframe, the direction of the current candle is the strongest
short-term signal. Buying 20% limits exposure per trade while still capturing
the move. Selling 100% on a down candle locks in the exit and frees capital.

## Risk Management
- Maximum 3 simultaneous positions (ETH, SOL, RAY), each ≤ 20% of holdings
- 0.3% fee per trade limits overtrading
- No leverage, no shorts
