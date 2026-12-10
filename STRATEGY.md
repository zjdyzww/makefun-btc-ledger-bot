# Strategy: 128-Candle Moving Average Crossover

## Approach
Track a 128-candle moving average (MA) of the close price per asset:
- **Buy 20%** when the close crosses BELOW the MA (oversold) and the asset is not held
- **Sell 100%** when the close crosses ABOVE the MA (overbought) and the asset is held
- **Hold** otherwise

## Rationale
In the practice window (288 steps, ~66 hours), markets are bearish (BTC -11.4%).
The 128-candle MA (~32 hours) smooths out 15-minute noise and identifies true
mean-reversion opportunities. Buying when price dips below its multi-day average
and selling when it bounces above captures the oscillation with minimal trades.

## Strategy Tuning (practice window)

| MA Window | Score   | Final BTC | Drawdown | Trades |
|-----------|---------|-----------|----------|--------|
| 4         | 0.752   | 0.869     | 13.4%    | 283    |
| 8         | 0.836   | 0.919     | 9.0%     | 206    |
| 16        | 0.873   | 0.939     | 7.0%     | 156    |
| 32        | 0.901   | 0.951     | 5.3%     | 112    |
| 64        | 0.918   | 0.961     | 4.5%     | 90     |
| **128**   | **0.940** | **0.974** | **3.5%** | **70** |
| 200       | 0.932   | 0.969     | 3.9%     | 84     |

MA_WINDOW=128 is the optimum: longer windows smooth too much (200/288 score drops),
shorter windows trade too often (4/8 have high drawdown and fees).

## Risk Management
- Maximum 3 simultaneous positions (ETH, SOL, RAY), each ≤ 20% of holdings
- 0.3% fee per trade
- No leverage, no shorts
- 128-candle MA (~32 hours) balances noise filtering vs responsiveness
