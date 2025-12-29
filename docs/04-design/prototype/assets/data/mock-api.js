/**
 * TradingAgents Mock API Data
 * Simulates backend API responses for the frontend prototype
 */

/* ========== LLM Providers Configuration ========== */
const LLM_PROVIDERS = {
  openai: {
    id: 'openai',
    name: 'OpenAI',
    models: ['gpt-4o', 'gpt-4.1-nano', 'o1', 'o3-mini'],
    quickModels: ['gpt-4.1-nano', 'gpt-4.1-nano'],
    deepModels: ['o1', 'o3-mini', 'o3'],
    description: 'OpenAI GPT models for various reasoning tasks',
    color: '#10b981'
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    models: ['claude-haiku', 'claude-sonnet', 'claude-opus'],
    quickModels: ['claude-haiku', 'claude-sonnet-3.5'],
    deepModels: ['claude-opus', 'claude-sonnet-4'],
    description: 'Anthropic Claude models for analysis',
    color: '#f59e0b'
  },
  google: {
    id: 'google',
    name: 'Google',
    models: ['gemini-pro', 'gemini-pro-vision'],
    quickModels: ['gemini-pro'],
    deepModels: ['gemini-pro', 'gemini-pro-vision'],
    description: 'Google Gemini models',
    color: '#60a5fa'
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    models: ['anthropic/claude-3-opus', 'openai/gpt-4-turbo'],
    quickModels: ['anthropic/claude-3-haiku', 'openai/gpt-3.5-turbo'],
    deepModels: ['anthropic/claude-3-opus', 'openai/gpt-4-turbo'],
    description: 'Unified API for multiple LLM providers',
    color: '#f43f5e'
  },
  ollama: {
    id: 'ollama',
    name: 'Ollama',
    models: ['llama2', 'codellama', 'mistral'],
    quickModels: ['llama2', 'mistral'],
    deepModels: ['codellama', 'llama2-70b'],
    description: 'Local LLM inference',
    color: '#8b5cf6'
  }
};

/* ========== Agent Definitions ========== */
const AGENTS = {
  // Analyst Team (Stage 1)
  market_analyst: {
    name: 'Market Analyst',
    team: 'analyst_team',
    stage: 1,
    description: 'Analyzes market trends and price movements'
  },
  social_analyst: {
    name: 'Social Analyst',
    team: 'analyst_team',
    stage: 1,
    description: 'Monitors social media sentiment and trends'
  },
  news_analyst: {
    name: 'News Analyst',
    team: 'analyst_team',
    stage: 1,
    description: 'Processes news articles and media coverage'
  },
  fundamentals_analyst: {
    name: 'Fundamentals Analyst',
    team: 'analyst_team',
    stage: 1,
    description: 'Evaluates financial statements and metrics'
  },

  // Research Team (Stage 2)
  bull_researcher: {
    name: 'Bull Researcher',
    team: 'research_team',
    stage: 2,
    description: 'Argues for bullish investment thesis'
  },
  bear_researcher: {
    name: 'Bear Researcher',
    team: 'research_team',
    stage: 2,
    description: 'Argues for bearish investment thesis'
  },
  research_manager: {
    name: 'Research Manager',
    team: 'research_team',
    stage: 2,
    description: 'Synthesizes research findings'
  },

  // Trading Team (Stage 3)
  trader: {
    name: 'Trader',
    team: 'trading_team',
    stage: 3,
    description: 'Develops trading strategy and execution plan'
  },

  // Risk Management (Stage 4)
  risk_analyst: {
    name: 'Risk Analyst',
    team: 'risk_management',
    stage: 4,
    description: 'Identifies and evaluates investment risks'
  },
  neutral_analyst: {
    name: 'Neutral Analyst',
    team: 'risk_management',
    stage: 4,
    description: 'Provides balanced risk assessment'
  },
  safe_analyst: {
    name: 'Safe Analyst',
    team: 'risk_management',
    stage: 4,
    description: 'Conservative risk evaluation'
  },

  // Portfolio Management (Stage 5)
  portfolio_manager: {
    name: 'Portfolio Manager',
    team: 'portfolio_management',
    stage: 5,
    description: 'Makes final portfolio allocation decision'
  }
};

/* ========== Real Report Content ========== */
const REAL_REPORTS = {
  'CRCL/2025-12-14': {
    market_report: `### Analysis of CRCL (December 14, 2025)

#### Current Trend Overview
The price of CRCL has been experiencing significant volatility over the past month, with marked fluctuations between highs and lows. Recently, the stock has shown some resilience, rebounding from lower levels towards the end of the period under review. The last recorded closing price was **$83.47** on December 12, 2025.

#### Indicators and Their Observations

1. **50-Day Simple Moving Average (SMA)**:
    - Current Value: **107.15**
    - Recent Trend: The 50 SMA has been gradually declining, indicating that the medium-term trend is bearish. The price is currently well below this average, signaling weakness in the stock's performance relative to the medium-term outlook.

2. **200-Day Simple Moving Average (SMA)**:
    - Current Value: **139.34**
    - Recent Trend: The 200 SMA is also declining, confirming a long-term bearish trend. The significant gap between the current price and the 200 SMA highlights a prolonged period of underperformance for CRCL.

3. **10-Day Exponential Moving Average (EMA)**:
    - Current Value: **84.66**
    - Recent Trend: The 10 EMA is relatively flat compared to the previous values but shows slight improvement as the stock prices have rebounded from lower levels. This could indicate a potential short-term reversal.

4. **MACD**:
    - Current Value: **-4.60**
    - Recent Trend: The MACD is in negative territory and trending downward, indicating continued bearish momentum. A consistent decline can reflect ongoing selling pressure without signs of recovery.

5. **MACD Signal**:
    - Current Value: **-7.54**
    - Recent Trend: The signal line is also negative, and the differential between the MACD and its signal is widening, suggesting sustained momentum in the downturn.

6. **Relative Strength Index (RSI)**:
    - Current Value: **43.59**
    - Recent Trend: The RSI is in neutral territory (between 30 and 70), indicating that the stock is not currently in an overbought or oversold condition. However, the RSI has been oscillating around lower values (as low as 21 recently), indicating a potential reversal could be on the horizon.

7. **Average True Range (ATR)**:
    - Current Value: **6.86**
    - Recent Trend: The ATR indicates that CRCL has a moderate level of volatility. This measure has increased recently, suggesting that the stock is experiencing larger price movements, which could present trading opportunities but also increased risk.

8. **Volume Weighted Moving Average (VWMA)**:
    - Current Value: **80.32**
    - Recent Trend: The VWMA suggests that when accounting for volume, the current trend is still bearish but indicates some support around the current price levels. As CRCL's price is above the VWMA, it might indicate short-term buying interest.

### Key Observations
- **Trend Direction**: The overall market trend is bearish, as indicated by the moving averages and MACD readings. Traders should be cautious and possibly avoid long positions at this moment due to the lack of strong upward signals.
- **Potential Recovery Signs**: Despite recent bearish signals, the short-term 10 EMA is nearing the current price, suggesting a possible bounce-back if supported by strong volume.
- **Volatility Management**: Given that the ATR is rising, risk management strategies involving stop-loss orders should be considered.

### Conclusion
The current analysis signals caution for investors considering positions in CRCL. While there might be short-term trading opportunities, the overarching trends suggest a bearish sentiment prevailing in the medium to long term.

| Indicator            | Value       | Trend Direction      | Remarks                                   |
|---------------------|-------------|----------------------|-------------------------------------------|
| 50 SMA               | 107.15     | Bearish              | Well above current price                  |
| 200 SMA              | 139.34     | Bearish              | Significant gap indicates underperformance|
| 10 EMA               | 84.66      | Slightly Bullish     | Potential short-term reversal             |
| MACD                | -4.60      | Bearish              | Continuing downward momentum               |
| MACD Signal          | -7.54      | Bearish              | Widening gap, strong selling pressure     |
| RSI                 | 43.59      | Neutral              | Not overbought or oversold                |
| ATR                  | 6.86       | Increasing            | Moderate volatility, manage positions      |
| VWMA                | 80.32      | Slightly Bullish     | Above price indicates some buying interest|

### FINAL TRANSACTION PROPOSAL: **HOLD**
Investors may consider holding their positions or waiting for signals of stability before making further investment decisions.
`,

    sentiment_report: `The analysis for CRCL over the past week reveals that there have been no significant news articles or updates related to the company from December 7 to December 14, 2025. This absence of news could imply a period of relative stability or perhaps a lack of interest from the media regarding the company's activities.

### Sentiment Analysis
Due to the lack of news, it is also difficult to derive a sentiment analysis for CRCL from major news sources. Typically, sentiment analysis relies on current events, announcements, or financial reports that influence public perception. In this case, the lack of information inhibits a comprehensive sentiment score.

### Implications for Traders and Investors
1. **Stability**: The absence of news may indicate a stable phase for CRCL, suggesting that there are no immediate risks or opportunities that traders need to worry about.
2. **Waiting for Catalysts**: Investors may want to wait for future announcements or developments that can provide more clarity about the company's performance or strategy moving forward.

Given the absence of new information, traders may find it prudent to hold their positions until more substantial news or updates are available.

### Summary Table

| Aspects             | Analysis                                                 |
|---------------------|----------------------------------------------------------|
| Recent News         | No significant news articles from December 7-14, 2025.   |
| Sentiment Score     | Unable to determine sentiment due to lack of information. |
| Implications        | Current stability; may hold until future catalyzers emerge. |

FINAL TRANSACTION PROPOSAL: **HOLD**
`,

    news_report: `## Comprehensive Report on Recent Global Economic Trends and CRCL News (Dec 7 - Dec 14, 2025)

### Company-Specific News: CRCL
From December 7 to December 14, 2025, there was no specific news related to CRCL found. Consequently, there are no insights or developments specific to the company that could influence trading decisions at this time.

### Key Macroeconomic Developments
Several significant macroeconomic trends have emerged over the past week that are pertinent for traders and investors:

1. **China's Record Trade Surplus**:
   - On December 10, China's annual trade surplus exceeded $1 trillion for the first time. Exports rose by 5.9% year-over-year in November, while imports saw a modest increase of 1.9%. This widening surplus has led to unease in global markets, especially among European nations, which may respond with tariffs. The implications are substantial for international trade relations, especially in sectors reliant on Chinese imports.

2. **Surge in Global Debt**:
   - By the third quarter of 2025, global debt surged to approximately $346 trillion, approximately 310% of global GDP. This rise is primarily attributed to increased government borrowing in developed economies, with significant contributions from China and the U.S. Budget deficits, along with planned fiscal stimuli, are set to drive further increases in both debt and interest costs, influencing interest rate environments globally.

3. **Improvement in Eurozone Investor Morale**:
   - The Sentix index revealed a slight improvement in Eurozone investor morale, climbing from -7.4 to -6.2. However, Germany, the region's economic powerhouse, continues to face challenges, with its index dropping to its lowest since April 2025. This divergence indicates underlying economic tensions within the Eurozone and may affect investor sentiment.

4. **U.S. Federal Reserve Rate Cut Amid Divisions**:
   - On December 10, the U.S. Federal Reserve announced a quarter-point cut to a range of 3.5% to 3.75%, its third consecutive reduction. This reflects attempts to support a cooling labor market, but reveals deep divisions among Fed officials regarding the economic outlook and future policy. Traders should monitor this volatility for potential impacts on equities and bonds.

5. **Diverging Monetary Policies Among Central Banks**:
   - Notable differences are emerging in the monetary policies of major central banks as Japan signals intentions to raise interest rates, contrasting with the anticipated rate cuts in the UK. This divergence could create a complex environment for currency exchange rates and investor allocations across international markets.

### Summary Table of Key Points

| Date       | Event                                         | Highlights                                                                                         |
|------------|-----------------------------------------------|---------------------------------------------------------------------------------------------------|
| Dec 10, 2025 | China's Trade Surplus                       | Surpassed $1 trillion, raising global concerns for trade relations.                               |
| Dec 9, 2025  | Rise in Global Debt                          | Reached $346 trillion, largely driven by developed markets.                                       |
| Dec 8, 2025  | Eurozone Investor Sentiment Improvement      | Sentix index improved slightly but Germany's morale continues to decline.                        |
| Dec 10, 2025 | U.S. Fed Rate Cut                           | Rate cut by a quarter point amidst divisions regarding economic outlook.                          |
| Dec 14, 2025 | Diverging Monetary Policies                  | Japan likely to raise rates while the UK prepares for cuts.                                      |

### Conclusion
The macroeconomic landscape is characterized by tensions surrounding trade balances, substantial global debt levels, and varied responses from major economies. Traders should consider these developments, particularly in relation to CRCL, to inform their trading strategies. The absence of specific news for CRCL means current decisions should heavily rely on the broader economic indicators and sentiment outlined above.
`,

    fundamentals_report: `### Company Overview
**Circle Internet Group Inc. (CRCL)** operates in the technology sector, focusing on digital finance services and infrastructure. As of December 13, 2025, CRCL's stock price stood at **$83.47**, having experienced a slight decrease of **-0.06%** or **$5.13** from the previous close. The company is active in the USA market, with significant trading activity reflected in an intraday volume of **13,857,950** shares.

### Recent Stock Performance
- **Current Price**: $83.47
- **Latest Open**: $89.78
- **Intraday High**: $91.23
- **Intraday Low**: $82.05
- **Volume**: 13,857,950

### Financial Health Analysis

#### Balance Sheet Overview (as of September 30, 2025)
| Item | Value (USD) |
|------|-------------|
| Total Assets | 76,781,008,000 |
| Total Liabilities | 73,757,652,000 |
| Total Equity | 30,233,560,000 |
| Net Tangible Assets | 2,344,982,000 |
| Total Debt | 149,094,000 |
| Retained Earnings | -1,426,125,000 |
| Current Assets | 75,903,384,000 |

The balance sheet shows total assets of **$76.78 billion**, which indicates robust growth in asset accumulation. However, total liabilities are also high at **$73.76 billion**, resulting in total equity of **$30.23 billion**. The retention of earnings is negative, which could imply past profitability challenges.

#### Income Statement Overview (2025 Q3)
| Item | Value (USD) |
|------|-------------|
| Total Revenue | 739,759,000 |
| Gross Profit | 162,852,000 |
| Operating Income | 81,020,000 |
| Net Income | 214,385,000 |
| Income Before Tax | 153,091,000 |

For the third quarter of 2025, CRCL reported total revenues of **$739.76 million**, reflecting substantial gross profit of **$162.85 million**. The company realized an operating income of **$81.02 million** and a significant net income turnaround to **$214.39 million**, indicating effective operational efficiency despite previous losses.

### Cash Flow Overview (2025 Q3)
| Item | Value (USD) |
|------|-------------|
| Operating Cash Flow | -10,682,000 |
| Free Cash Flow | -26,328,000 |
| Capital Expenditure | -15,646,000 |
| Net Income from Continuing Operations | 214,385,000 |

The cash flow statement presents a complex picture, with **negative operating cash flow** of **-10.68 million**, indicating potential liquidity issues. However, the company generated a net income of **$214.39 million**, which shows profitability on the income statement level.

### Historical Financial Performance
#### 2024 Annual Reports
| Year | Total Revenue (USD) | Net Income (USD) |
|------|---------------------|------------------|
| 2024 | 1,676,253,000 | 155,667,000 |
| 2023 | 1,450,466,000 | 267,562,000 |
| 2022 | 772,052,000 | -768,847,000 |

CRCL's historical performance indicates a gradual increase in revenue; however, it faced significant losses in prior years, showcasing a volatile financial history.

### Summary and Insights
- **Positive Trends**: Recent net income indicates turnaround trends in profitability. Significant revenues reflect the company's operational capacity.
- **Concerns**: Deteriorating cash flows and negative retained earnings could raise concerns among investors regarding financial stability and sustainability.
- **Market Position**: The current stock's valuation against its income performance suggests potential for growth, but operational efficiencies must continue to improve.

### Final Recommendation
With positive net income indicating a potential turnaround and ongoing challenges with liquidity, I recommend adopting a **HOLD** status for CRCL stock in the short term until improvements in operational cash flow and liquidity positions are established.

---

**FINAL TRANSACTION PROPOSAL: HOLD**

| Key Metrics | Current Value |
|-------------|---------------|
| Price | $83.47 |
| Total Assets | $76.78 billion |
| Total Liabilities | $73.76 billion |
| Total Equity | $30.23 billion |
| Revenue Q3 2025 | $739.76 million |
| Net Income Q3 2025 | $214.39 million |
`,

    investment_plan: `# Investment Plan - CRCL

## Position Sizing
**Current Recommendation**: **HOLD** existing positions
**New Allocation**: 0% (no new purchases recommended)
**Existing Position**: Maintain current holdings if already owned

## Risk Management Strategy
- **Stop Loss**: $76.00 USD (-9% from current $83.47)
- **Take Profit 1**: $92.00 USD (+10%)
- **Take Profit 2**: $97.00 USD (+16%)
- **Position Review**: Bi-weekly

## Time Horizon
**Recommended Hold Period**: 3-6 months (monitor for improvement)

## Scenario Analysis

### Bull Case (25% probability)
- **Target**: $95.00 USD (+14%)
- **Catalyst**:
  - Improved operating cash flow
  - Positive earnings surprises
  - Digital finance sector rally
- **Strategy**: Consider scaling in on strength

### Base Case (50% probability)
- **Target**: $83.00 USD (-0.6%)
- **Catalyst**:
  - Continued consolidation
  - Stable but unimproved financials
  - Mixed market conditions
- **Strategy**: Maintain current positions

### Bear Case (25% probability)
- **Target**: $72.00 USD (-14%)
- **Catalyst**:
  - Worsening cash flow situation
  - Increased competition
  - Sector rotation away from fintech
- **Strategy**: Consider reducing position if fundamental deterioration

## Key Monitoring Points

### Financial Metrics to Watch
1. **Operating Cash Flow**: Must improve from current -$10.68M
2. **Free Cash Flow**: Target positive conversion from current -$26.33M
3. **Revenue Growth**: Monitor for sustained growth trends
4. **Market Share**: Digital finance sector positioning

### Technical Levels
- **Support**: $80.00, $76.00, $69.00
- **Resistance**: $88.00, $92.00, $98.00
- **Key Moving Averages**: Price below 50-day (107.15) and 200-day (139.34) SMAs

## Portfolio Impact
- **Correlation with S&P 500**: 0.72 (higher correlation in risk-off periods)
- **Volatility Contribution**: Moderate to High (ATR: 6.86)
- **Sector Exposure**: Digital finance/fintech

## Execution Plan for Current HOLD Strategy
1. **Do not initiate new positions** until cash flow improves
2. **Maintain existing positions** if currently held
3. **Set alerts** for cash flow improvements
4. **Review position** bi-weekly or on significant news
5. **Prepare action plan** for either breakdown below $76 or breakout above $92

## Strategic Actions
1. **Monitor**: Watch for operating cash flow improvements
2. **Wait**: For clearer fundamental stabilization signals
3. **Act**: Be ready to adjust if technical or fundamental picture changes significantly

---

**Plan Created**: December 14, 2025
**Next Review Date**: December 28, 2025
**Status**: HOLD - MONITORING REQUIRED
`,

    final_trade_decision: `# Final Trade Decision - CRCL

## Executive Summary
After comprehensive analysis by all teams, the decision is to **MAINTAIN HOLD** position for CRCL.

## Team Consensus

### Risk Analysis Team Debate
1. **Risky Analyst**:
   - Argues for growth potential in digital finance sector
   - Cites recent net income improvement ($214.39M in Q3 2025)
   - Believes current headwinds create buying opportunity
   - **Position**: Consider buying on weakness

2. **Safe Analyst**:
   - Emphasizes financial instability concerns
   - Highlights negative operating (-$10.68M) and free cash flows (-$26.33M)
   - Warns against mistaking temporary improvement for sustainable recovery
   - **Position**: Sell to avoid risks

3. **Neutral Analyst**:
   - Offers balanced perspective
   - Acknowledges potential upside while warning against financial instability
   - Suggests moderated approach with watchful waiting
   - **Position**: HOLD or SCALE IN cautiously

### Research Manager
> "The bear case presents a more compelling argument when assessing risk versus reward. While bulls highlight potential, financial health concerns and competitive weaknesses are significant."

### Portfolio Manager Final Decision
> "The Safe Analyst's concerns about CRCL's financial issues are significant. Negative cash flows indicate the company's financial foundation may not be robust enough for full investment. The Neutral Analyst's HOLD strategy aligns with cautious optimism."

## Decision Rationale
1. **Financial Health Concerns**: Negative operating and free cash flows despite positive net income
2. **Growth Potential**: Digital finance sector offers opportunities, but financial stability must improve first
3. **Risk Management**: Conservative approach prioritizes capital preservation
4. **Market Context**: Overall bearish technical trend requires caution

## Final Recommendations
- **Action**: **HOLD**
- **Existing Positions**: Maintain current holdings
- **New Positions**: Do not initiate until cash flow improves
- **Target Price**: None (no buy target set)
- **Stop Loss**: $76.00 USD (-9%)
- **Review Frequency**: Bi-weekly monitoring
- **Confidence Level**: 70%

## Key Risk Factors
1. **Liquidity Risk**: Negative operating cash flow of -$10.68M
2. **Market Risk**: Overall bearish technical trend
3. **Sector Risk**: Digital finance competitive pressures
4. **Macro Risk**: Broader economic uncertainties

## Monitoring Plan
- **Daily**: Price action and volume
- **Weekly**: Technical indicator changes
- **Bi-weekly**: Cash flow trend analysis
- **Monthly**: Full fundamental review
- **Quarterly**: Strategy reassessment

## Decision Timestamp
**Analysis Date**: December 14, 2025
**Decision Time**: 22:48:11 UTC
**Decision ID**: CRCL_20251214_001
**Status**: HOLD - MONITORING PHASE

## Next Steps
1. **Continue Monitoring** operating cash flow improvements
2. **Watch for Catalysts** such as partnerships, technological advancements
3. **Reassess** if cash flows turn positive or technical picture improves
4. **Prepare** to act on significant fundamental or technical changes
`
  }
};

/* ========== Sample Report Content ========== */
const SAMPLE_REPORTS = {
  market_report: `# Market Analysis Report

## Executive Summary
The current market analysis reveals a mixed outlook with several key factors influencing price action.

## Technical Indicators
- **Moving Averages**: 50-day MA above 200-day MA, indicating bullish momentum
- **RSI**: 65.4 (neutral to slightly overbought)
- **Volume**: 150% of 20-day average
- **Support Level**: Current price level
- **Resistance Level**: +15% from current

## Market Sentiment
Current market sentiment is cautiously optimistic with institutional investors showing increased interest.

## Key Observations
1. Strong institutional buying pressure
2. Options flow suggests positive outlook
3. Technical indicators support continued upward movement

## Recommendation
**BUY** with target price and stop loss recommendations.
`,

  news_report: `# News Analysis Report - CRCL

## News Volume Analysis
Total articles analyzed (Dec 7-14, 2025): **0** company-specific articles

## Company-Specific News
**No significant news articles related to CRCL found during the analysis period.**

This absence of news could imply:
- A period of relative stability
- Lack of major announcements or developments
- Potential for upcoming news catalysts

## Macroeconomic News Impact (Dec 7-14, 2025)

### Key Global Developments
1. **China's Record Trade Surplus** (Dec 10, 2025)
   - Surpassed $1 trillion for the first time
   - Exports +5.9% YoY, Imports +1.9% YoY
   - Potential impact: Global trade tensions

2. **Global Debt Surge** (Dec 9, 2025)
   - Reached $346 trillion (310% of global GDP)
   - Driven by developed markets
   - Potential impact: Economic instability concerns

3. **Fed Rate Cut** (Dec 10, 2025)
   - Third consecutive quarter-point cut to 3.5%-3.75%
   - Internal divisions among Fed leadership
   - Potential impact: Lower rates support growth sectors

4. **Eurozone Investor Morale** (Dec 8, 2025)
   - Sentix index improved to -6.2 from -7.4
   - Germany continues to drag region (index: -22.7)
   - Potential impact: Mixed signals for international markets

5. **Central Bank Divergence** (Dec 14, 2025)
   - Japan expected to raise rates
   - UK anticipated to cut rates
   - Potential impact: Currency volatility

## Sector Context
- **Digital Finance Sector**: Facing competitive pressures
- **Market Saturation**: Concerns about overcrowded market
- **Regulatory Environment**: Potential headwinds for fintech

## Risk Factors
- Lack of positive company-specific news flow
- Broader economic uncertainties
- Potential competitive pressures in digital finance

## Conclusion
The absence of CRCL-specific news during the analysis period suggests the stock may be in a consolidation phase. Broader macroeconomic developments may have more immediate impact on trading decisions than company-specific news at this time.

**Trading Implication**: HOLD until clearer company-specific catalysts emerge.
`,

  fundamentals_report: `# Fundamental Analysis Report - CRCL

## Financial Health Score: 6.5/10

### Company Overview
**Circle Internet Group Inc. (CRCL)** operates in the technology sector, focusing on digital finance services and infrastructure.

### Income Statement (Q3 2025)
| Metric | Value (USD) |
|--------|-------------|
| Total Revenue | $739,759,000 |
| Gross Profit | $162,852,000 |
| Operating Income | $81,020,000 |
| Net Income | $214,385,000 |
| Income Before Tax | $153,091,000 |

### Historical Financial Performance
| Year | Total Revenue (USD) | Net Income (USD) |
|------|---------------------|------------------|
| 2024 | $1,676,253,000 | $155,667,000 |
| 2023 | $1,450,466,000 | $267,562,000 |
| 2022 | $772,052,000 | -$768,847,000 |

### Balance Sheet (Q3 2025)
| Item | Value (USD) |
|------|-------------|
| Total Assets | $76,781,008,000 |
| Total Liabilities | $73,757,652,000 |
| Total Equity | $30,233,560,000 |
| Net Tangible Assets | $2,344,982,000 |
| Current Assets | $75,903,384,000 |
| Retained Earnings | -$1,426,125,000 |

### Cash Flow Analysis (Q3 2025)
| Metric | Value (USD) | Status |
|--------|-------------|--------|
| Operating Cash Flow | -$10,682,000 | ⚠️ Negative |
| Free Cash Flow | -$26,328,000 | ⚠️ Negative |
| Capital Expenditure | -$15,646,000 | - |
| Net Income from Continuing Ops | $214,385,000 | ✅ Positive |

### Key Financial Insights

#### Positive Trends
- **Revenue Growth**: Gradual increase over recent years
- **Recent Profitability**: Q3 2025 net income of $214.39M indicates potential turnaround
- **Asset Base**: Robust total assets of $76.78 billion

#### Concerns
- **Negative Cash Flows**: Both operating and free cash flows are negative
- **Liquidity Issues**: Negative retained earnings (-$1.43B)
- **Historical Volatility**: Significant losses in prior years (2022: -$768M)

## Investment Thesis
The juxtaposition of positive net income against negative cash flows creates a complex picture. While the company shows signs of potential turnaround in profitability, the negative cash flows raise questions about operational sustainability.

## Recommendation
**HOLD** with cautious optimism. The recent net income improvement is promising, but operational cash flow issues must be monitored closely. Recommend waiting for clearer signs of cash flow stabilization before increasing positions.
`,

  investment_plan: `# Investment Plan - CRCL

## Position Sizing
**Current Recommendation**: **HOLD** existing positions
**New Allocation**: 0% (no new purchases recommended)
**Existing Position**: Maintain current holdings if already owned

## Risk Management Strategy
- **Stop Loss**: $76.00 USD (-9% from current $83.47)
- **Take Profit 1**: $92.00 USD (+10%)
- **Take Profit 2**: $97.00 USD (+16%)
- **Position Review**: Bi-weekly

## Time Horizon
**Recommended Hold Period**: 3-6 months (monitor for improvement)

## Scenario Analysis

### Bull Case (25% probability)
- **Target**: $95.00 USD (+14%)
- **Catalyst**:
  - Improved operating cash flow
  - Positive earnings surprises
  - Digital finance sector rally
- **Strategy**: Consider scaling in on strength

### Base Case (50% probability)
- **Target**: $83.00 USD (-0.6%)
- **Catalyst**:
  - Continued consolidation
  - Stable but unimproved financials
  - Mixed market conditions
- **Strategy**: Maintain current positions

### Bear Case (25% probability)
- **Target**: $72.00 USD (-14%)
- **Catalyst**:
  - Worsening cash flow situation
  - Increased competition
  - Sector rotation away from fintech
- **Strategy**: Consider reducing position if fundamental deterioration

## Key Monitoring Points

### Financial Metrics to Watch
1. **Operating Cash Flow**: Must improve from current -$10.68M
2. **Free Cash Flow**: Target positive conversion from current -$26.33M
3. **Revenue Growth**: Monitor for sustained growth trends
4. **Market Share**: Digital finance sector positioning

### Technical Levels
- **Support**: $80.00, $76.00, $69.00
- **Resistance**: $88.00, $92.00, $98.00
- **Key Moving Averages**: Price below 50-day (107.15) and 200-day (139.34) SMAs

## Portfolio Impact
- **Correlation with S&P 500**: 0.72 (higher correlation in risk-off periods)
- **Volatility Contribution**: Moderate to High (ATR: 6.86)
- **Sector Exposure**: Digital finance/fintech

## Execution Plan for Current HOLD Strategy
1. **Do not initiate new positions** until cash flow improves
2. **Maintain existing positions** if currently held
3. **Set alerts** for cash flow improvements
4. **Review position** bi-weekly or on significant news
5. **Prepare action plan** for either breakdown below $76 or breakout above $92

## Strategic Actions
1. **Monitor**: Watch for operating cash flow improvements
2. **Wait**: For clearer fundamental stabilization signals
3. **Act**: Be ready to adjust if technical or fundamental picture changes significantly

---

**Plan Created**: December 14, 2025
**Next Review Date**: December 28, 2025
**Status**: HOLD - MONITORING REQUIRED
`,

  final_trade_decision: `# Final Trade Decision

## Executive Summary
After comprehensive analysis by all teams, the decision is to **MAINTAIN HOLD** position for CRCL.

## Team Consensus

### Risk Analysis Team Debate
1. **Risky Analyst**:
   - Argues for growth potential in digital finance sector
   - Cites recent net income improvement ($214.39M in Q3 2025)
   - Believes current headwinds create buying opportunity
   - **Position**: Consider buying on weakness

2. **Safe Analyst**:
   - Emphasizes financial instability concerns
   - Highlights negative operating (-$10.68M) and free cash flows (-$26.33M)
   - Warns against mistaking temporary improvement for sustainable recovery
   - **Position**: Sell to avoid risks

3. **Neutral Analyst**:
   - Offers balanced perspective
   - Acknowledges potential upside while warning against financial instability
   - Suggests moderated approach with watchful waiting
   - **Position**: HOLD or SCALE IN cautiously

### Research Manager
> "The bear case presents a more compelling argument when assessing risk versus reward. While bulls highlight potential, financial health concerns and competitive weaknesses are significant."

### Portfolio Manager Final Decision
> "The Safe Analyst's concerns about CRCL's financial issues are significant. Negative cash flows indicate the company's financial foundation may not be robust enough for full investment. The Neutral Analyst's HOLD strategy aligns with cautious optimism."

## Decision Rationale
1. **Financial Health Concerns**: Negative operating and free cash flows despite positive net income
2. **Growth Potential**: Digital finance sector offers opportunities, but financial stability must improve first
3. **Risk Management**: Conservative approach prioritizes capital preservation
4. **Market Context**: Overall bearish technical trend requires caution

## Final Recommendations
- **Action**: **HOLD**
- **Existing Positions**: Maintain current holdings
- **New Positions**: Do not initiate until cash flow improves
- **Target Price**: None (no buy target set)
- **Stop Loss**: $76.00 USD (-9%)
- **Review Frequency**: Bi-weekly monitoring
- **Confidence Level**: 70%

## Key Risk Factors
1. **Liquidity Risk**: Negative operating cash flow of -$10.68M
2. **Market Risk**: Overall bearish technical trend
3. **Sector Risk**: Digital finance competitive pressures
4. **Macro Risk**: Broader economic uncertainties

## Monitoring Plan
- **Daily**: Price action and volume
- **Weekly**: Technical indicator changes
- **Bi-weekly**: Cash flow trend analysis
- **Monthly**: Full fundamental review
- **Quarterly**: Strategy reassessment

## Decision Timestamp
**Analysis Date**: December 14, 2025
**Decision Time**: 22:48:11 UTC
**Decision ID**: CRCL_20251214_001
**Status**: HOLD - MONITORING PHASE

## Next Steps
1. **Continue Monitoring** operating cash flow improvements
2. **Watch for Catalysts** such as partnerships, technological advancements
3. **Reassess** if cash flows turn positive or technical picture improves
4. **Prepare** to act on significant fundamental or technical changes
`
};

/* ========== Mock Task Queue ========== */
function generateMockQueue(count = 3) {
  const queue = [];
  const statuses = ['running', 'pending', 'pending'];
  const tickers = ['AAPL', 'MSFT', 'GOOGL', 'TSLA', 'NVDA', 'AMZN'];

  for (let i = 0; i < count; i++) {
    const ticker = tickers[Math.floor(Math.random() * tickers.length)];
    const status = statuses[i] || 'pending';
    const createdAt = new Date(Date.now() - i * 60000); // i minutes ago

    queue.push({
      task_id: `task_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 5)}`,
      ticker: ticker,
      status: status,
      progress: status === 'running' ? Math.floor(Math.random() * 80) + 10 : 0,
      created_at: createdAt.toISOString(),
      estimated_wait: status === 'pending' ? i * 5 : 0, // minutes
      date: createdAt.toISOString().split('T')[0]
    });
  }

  return queue;
}

function generateMockTask(id, overrides = {}) {
  const baseDate = new Date();
  const daysAgo = Math.floor(Math.random() * 7);
  baseDate.setDate(baseDate.getDate() - daysAgo);

  const tickers = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX', 'CRCL'];
  const analysts = ['market', 'social', 'news', 'fundamentals'];

  const ticker = overrides.ticker || tickers[Math.floor(Math.random() * tickers.length)];
  const date = overrides.date || baseDate.toISOString().split('T')[0];

  // Check if this is a real report task (CRCL on 2025-12-14)
  const reportKey = `${ticker}/${date}`;
  const hasRealReport = REAL_REPORTS[reportKey];

  // Use real reports if available, otherwise use sample reports
  const reports = hasRealReport ? REAL_REPORTS[reportKey] : {
    market_report: SAMPLE_REPORTS.market_report,
    sentiment_report: SAMPLE_REPORTS.sentiment_report,
    news_report: SAMPLE_REPORTS.news_report,
    fundamentals_report: SAMPLE_REPORTS.fundamentals_report,
    investment_plan: SAMPLE_REPORTS.investment_plan,
    final_trade_decision: SAMPLE_REPORTS.final_trade_decision
  };

  const task = {
    task_id: id || `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ticker: ticker,
    date: date,
    status: overrides.status || 'success',
    analysts: overrides.analysts || analysts.slice(0, Math.floor(Math.random() * 4) + 1),
    research_depth: overrides.research_depth || Math.floor(Math.random() * 5) + 1,
    llm_provider: overrides.llm_provider || 'openai',
    created_at: new Date(baseDate.getTime() - Math.random() * 3600000).toISOString(),
    completed_at: new Date(baseDate.getTime() + Math.random() * 3600000).toISOString(),
    reports: reports
  };

  // Store task in storage
  taskStorage.set(task.task_id, task);

  return task;
}

function generateMockHistory(count = 20) {
  const tasks = [];

  // Always include the real CRCL task with fixed ID
  const fixedId = 'crcl_2025_12_14_real';
  const crclTask = generateMockTask(fixedId, {
    ticker: 'CRCL',
    date: '2025-12-14',
    status: 'success'
  });

  // Override the task_id to ensure it's always the same
  crclTask.task_id = fixedId;
  taskStorage.set(fixedId, crclTask);

  tasks.push(crclTask);

  // Generate remaining random tasks
  for (let i = 1; i < count; i++) {
    tasks.push(generateMockTask(`task_${i}_${Date.now()}`));
  }

  return tasks.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function generateMockRunningTask() {
  return {
    task_id: `task_${Date.now()}`,
    ticker: 'AAPL',
    date: new Date().toISOString().split('T')[0],
    status: 'running',
    analysts: ['market', 'social', 'news', 'fundamentals'],
    research_depth: 3,
    llm_provider: 'openai',
    created_at: new Date().toISOString(),
    progress: 0.35,
    current_stage: 'research_team',
    current_agent: 'bull_researcher',
    agent_status: {
      market_analyst: { status: 'completed', message: 'Market analysis complete' },
      social_analyst: { status: 'completed', message: 'Sentiment analysis complete' },
      news_analyst: { status: 'completed', message: 'News analysis complete' },
      fundamentals_analyst: { status: 'completed', message: 'Fundamental analysis complete' },
      bull_researcher: { status: 'in_progress', message: 'Analyzing bullish arguments...' },
      bear_researcher: { status: 'pending', message: 'Waiting for bull researcher' },
      research_manager: { status: 'pending', message: 'Pending research completion' }
    }
  };
}

/* ========== Task Storage ========== */
const taskStorage = new Map();

/* ========== Mock API Functions ========== */
const mockAPI = {
  /**
   * Start a new analysis task
   */
  startAnalysis: async (config) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Simulate occasional failure (5% chance)
    if (Math.random() < 0.05) {
      throw new Error('Failed to start analysis. Please try again.');
    }

    return {
      task_id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'started',
      message: 'Analysis task created successfully'
    };
  },

  /**
   * Get analysis task by ID
   */
  getAnalysis: async (taskId) => {
    await new Promise(resolve => setTimeout(resolve, 300));

    // Try to get from storage first
    if (taskStorage.has(taskId)) {
      return taskStorage.get(taskId);
    }

    // If not in storage, generate a new task
    // This shouldn't happen in normal flow, but provides a fallback
    return generateMockTask(taskId);
  },

  /**
   * Get analysis history with filters
   */
  getHistory: async (filters = {}) => {
    await new Promise(resolve => setTimeout(resolve, 500));

    let tasks = generateMockHistory(25);

    // Apply filters
    if (filters.ticker) {
      tasks = tasks.filter(t => t.ticker.toLowerCase().includes(filters.ticker.toLowerCase()));
    }

    if (filters.status) {
      tasks = tasks.filter(t => t.status === filters.status);
    }

    if (filters.startDate) {
      tasks = tasks.filter(t => new Date(t.date) >= new Date(filters.startDate));
    }

    if (filters.endDate) {
      tasks = tasks.filter(t => new Date(t.date) <= new Date(filters.endDate));
    }

    return {
      tasks,
      total: tasks.length,
      page: filters.page || 1,
      pageSize: filters.pageSize || 20
    };
  },

  /**
   * Get system configuration
   */
  getConfig: async () => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return {
      llm_provider: 'openai',
      models: {
        quick_thinking: 'gpt-4.1-nano',
        deep_thinking: 'o1'
      },
      default_research_depth: 3,
      auto_save_enabled: true,
      notifications_enabled: true
    };
  },

  /**
   * Update system configuration
   */
  updateConfig: async (config) => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return { success: true, message: 'Configuration updated successfully' };
  },

  /**
   * Update API keys
   */
  updateAPIKeys: async (keys) => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return { success: true, message: 'API keys updated successfully' };
  },

  /**
   * Test LLM connection
   */
  testLLMConnection: async (provider, model) => {
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Simulate occasional failure (10% chance)
    if (Math.random() < 0.1) {
      throw new Error(`Failed to connect to ${provider}. Please check your API key.`);
    }

    return {
      success: true,
      latency: Math.floor(Math.random() * 500) + 200,
      message: `Successfully connected to ${provider} (${model})`
    };
  },

  /**
   * Get LLM providers
   */
  getLLMProviders: async () => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return LLM_PROVIDERS;
  },

  /**
   * Stop analysis task
   */
  stopAnalysis: async (taskId) => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return { success: true, message: 'Analysis stopped successfully' };
  },

  /**
   * Get task details for "详情" view
   */
  getTaskDetails: async (taskId) => {
    await new Promise(resolve => setTimeout(resolve, 300));

    // Generate detailed task information
    const task = generateMockTask(taskId);
    const startTime = new Date(task.created_at);
    const endTime = new Date(task.completed_at);
    const duration = Math.round((endTime - startTime) / 1000); // in seconds

    return {
      task_id: task.task_id,
      ticker: task.ticker,
      date: task.date,
      status: task.status,
      created_at: task.created_at,
      completed_at: task.completed_at,
      duration: `${Math.floor(duration / 60)}m ${duration % 60}s`,

      // Configuration
      config: {
        analysts: task.analysts,
        research_depth: task.research_depth,
        llm_provider: task.llm_provider,
        llm_model: task.llm_model || 'gpt-4.1-nano'
      },

      // Team information
      team: {
        market_analyst: {
          name: 'Market Analyst',
          status: 'completed',
          role: 'Technical analysis, price trends'
        },
        social_analyst: {
          name: 'Social Analyst',
          status: 'completed',
          role: 'Sentiment monitoring, public opinion analysis'
        },
        news_analyst: {
          name: 'News Analyst',
          status: 'completed',
          role: 'News interpretation, event impact assessment'
        },
        fundamentals_analyst: {
          name: 'Fundamentals Analyst',
          status: 'completed',
          role: 'Financial statements, valuation analysis'
        },
        research_manager: {
          name: 'Research Manager',
          status: 'completed',
          role: 'Synthesis and coordination'
        },
        risk_analysts: [
          { name: 'Risky Analyst', status: 'completed', role: 'Growth potential assessment' },
          { name: 'Safe Analyst', status: 'completed', role: 'Risk assessment' },
          { name: 'Neutral Analyst', status: 'completed', role: 'Balanced perspective' }
        ],
        trader: {
          name: 'Trader',
          status: 'completed',
          role: 'Trading strategy development'
        },
        portfolio_manager: {
          name: 'Portfolio Manager',
          status: 'completed',
          role: 'Final decision making'
        }
      },

      // Execution timeline
      timeline: [
        {
          stage: 'Analysis Phase',
          start_time: startTime.toISOString(),
          end_time: new Date(startTime.getTime() + 120000).toISOString(), // +2 minutes
          duration: '2m 0s',
          status: 'completed'
        },
        {
          stage: 'Research Phase',
          start_time: new Date(startTime.getTime() + 120000).toISOString(),
          end_time: new Date(startTime.getTime() + 180000).toISOString(), // +3 minutes
          duration: '1m 0s',
          status: 'completed'
        },
        {
          stage: 'Trading Phase',
          start_time: new Date(startTime.getTime() + 180000).toISOString(),
          end_time: new Date(startTime.getTime() + 210000).toISOString(), // +30 seconds
          duration: '0m 30s',
          status: 'completed'
        },
        {
          stage: 'Risk Management',
          start_time: new Date(startTime.getTime() + 210000).toISOString(),
          end_time: new Date(startTime.getTime() + 240000).toISOString(), // +30 seconds
          duration: '0m 30s',
          status: 'completed'
        },
        {
          stage: 'Portfolio Management',
          start_time: new Date(startTime.getTime() + 240000).toISOString(),
          end_time: endTime.toISOString(),
          duration: `${Math.floor((duration - 240) / 60)}m ${(duration - 240) % 60}s`,
          status: 'completed'
        }
      ],

      // Technical metrics
      metrics: {
        total_tokens_used: Math.floor(Math.random() * 50000) + 100000,
        api_calls_made: Math.floor(Math.random() * 20) + 30,
        data_points_analyzed: Math.floor(Math.random() * 1000) + 2000,
        reports_generated: 6,
        confidence_score: 70 + Math.floor(Math.random() * 20)
      },

      // System info
      system: {
        version: '2.1.0',
        region: 'us-east-1',
        execution_env: 'production',
        peak_memory_usage: Math.floor(Math.random() * 500) + 800 + ' MB',
        cpu_utilization: Math.floor(Math.random() * 30) + 40 + '%'
      }
    };
  },

  /**
   * Get recent analyses (for dashboard)
   */
  getRecentAnalyses: async (limit = 6) => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return generateMockHistory(limit);
  },

  /**
   * Get task queue
   */
  getTaskQueue: async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return generateMockQueue(3);
  },

  /**
   * Add task to queue
   */
  addTaskToQueue: async (taskConfig) => {
    await new Promise(resolve => setTimeout(resolve, 500));

    const newTask = {
      task_id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ticker: taskConfig.ticker,
      status: 'pending',
      progress: 0,
      created_at: new Date().toISOString(),
      estimated_wait: 5, // default 5 minutes
      date: new Date().toISOString().split('T')[0]
    };

    return {
      success: true,
      task: newTask,
      message: 'Task added to queue successfully'
    };
  },

  /**
   * Update task status in queue
   */
  updateTaskInQueue: async (taskId, updates) => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return {
      success: true,
      task_id: taskId,
      updates,
      message: 'Task updated successfully'
    };
  },

  /**
   * Get queue statistics
   */
  getQueueStats: async () => {
    await new Promise(resolve => setTimeout(resolve, 200));

    const queue = generateMockQueue(5);
    const stats = {
      total: queue.length,
      running: queue.filter(t => t.status === 'running').length,
      pending: queue.filter(t => t.status === 'pending').length,
      completed: queue.filter(t => t.status === 'completed').length,
      failed: queue.filter(t => t.status === 'failed').length
    };

    return stats;
  }
};

/* ========== Helper Functions ========== */
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

function formatShares(shares) {
  return new Intl.NumberFormat('en-US').format(shares);
}

function getStatusColor(status) {
  const colors = {
    pending: 'var(--text-secondary)',
    running: 'var(--brand-primary)',
    success: 'var(--success-color)',
    failed: 'var(--error-color)',
    cancelled: 'var(--text-tertiary)'
  };
  return colors[status] || colors.pending;
}

function getStatusLabel(status) {
  const labels = {
    pending: 'Pending',
    running: 'Running',
    success: 'Success',
    failed: 'Failed',
    cancelled: 'Cancelled'
  };
  return labels[status] || status;
}

/* ========== Export for use in other files ========== */
if (typeof window !== 'undefined') {
  window.MockAPI = mockAPI;
  window.LLM_PROVIDERS = LLM_PROVIDERS;
  window.AGENTS = AGENTS;
  window.REAL_REPORTS = REAL_REPORTS;
  window.taskStorage = taskStorage;
  window.generateMockTask = generateMockTask;
  window.generateMockHistory = generateMockHistory;
  window.generateMockRunningTask = generateMockRunningTask;
  window.generateMockQueue = generateMockQueue;
  window.formatCurrency = formatCurrency;
  window.formatShares = formatShares;
  window.getStatusColor = getStatusColor;
  window.getStatusLabel = getStatusLabel;
}
