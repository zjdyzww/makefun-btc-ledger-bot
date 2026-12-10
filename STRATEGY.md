# Strategy: 4-Candle Moving Average Crossover

## Approach
Track a 4-candle moving average (MA) of the close price per asset:
- **Buy 20%** when the close crosses BELOW the MA (oversold) and the asset is not held
- **Sell 100%** when the close crosses ABOVE the MA (overbought) and the asset is held
- **Hold** otherwise

## Rationale
In the practice window, markets are bearish (BTC -11.4% over 288 steps) with
downward momentum. The 4-candle MA smooths out 15-minute noise and identifies
true mean-reversion opportunities. Buying when price dips below its recent
average and selling when it bounces above captures the oscillation with fewer
trades (283 vs 440 for raw momentum) and lower drawdown (13.4% vs 21.2%).

## Local Practice Score
- Final BTC: 0.869 (86.9% of starting capital)
- Worst drawdown: 13.4%
- Score: 0.752 (final BTC × (1 - drawdown))
- Trades: 283 (106 ETH, 94 SOL, 83 RAY)
- Fees paid: 0.158 BTC (0.3% per trade)

## Risk Management
- Maximum 3 simultaneous positions (ETH, SOL, RAY), each ≤ 20% of holdings
- 0.3% fee per trade
- No leverage, no shorts
- MA window of 4 candles (1 hour) balances responsiveness vs noise
