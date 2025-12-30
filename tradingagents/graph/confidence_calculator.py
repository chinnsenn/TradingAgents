# TradingAgents/graph/confidence_calculator.py

"""
Confidence Score Calculator

Calculates dynamic confidence score based on agent analysis results.
Uses multi-dimensional evaluation: analyst consensus, debate strength analysis.
"""

import re
from typing import Dict, Any, Tuple


class ConfidenceCalculator:
    """Calculate confidence score based on agent analysis results."""
    
    # Weights for each dimension
    ANALYST_WEIGHT = 0.30
    INVEST_DEBATE_WEIGHT = 0.35
    RISK_DEBATE_WEIGHT = 0.35
    
    # Base confidence to avoid extreme low values
    BASE_CONFIDENCE = 0.4
    
    # Keywords indicating strong conviction
    STRONG_CONVICTION_KEYWORDS = [
        '强烈', '坚定', '明确', '显著', '确定', '毫无疑问',
        'strongly', 'definitely', 'clearly', 'certainly', 'undoubtedly'
    ]
    
    # Keywords indicating weak conviction
    WEAK_CONVICTION_KEYWORDS = [
        '可能', '或许', '也许', '不确定', '考虑', '观望',
        'maybe', 'perhaps', 'possibly', 'uncertain', 'might'
    ]
    
    # Signal keywords
    BUY_KEYWORDS = ['buy', 'bullish', '买入', '看涨', '增持', '建议买入']
    SELL_KEYWORDS = ['sell', 'bearish', '卖出', '看跌', '减持', '建议卖出']
    HOLD_KEYWORDS = ['hold', 'neutral', '持有', '中性', '观望']

    def calculate(self, final_state: Dict[str, Any], recommendation: str) -> float:
        """
        Calculate confidence score based on final state and recommendation.
        
        Args:
            final_state: The complete state dict from TradingAgentsGraph
            recommendation: The extracted recommendation (BUY/SELL/HOLD)
            
        Returns:
            float: Confidence score between 0.4 and 1.0
        """
        # 1. Analyst consensus score
        analyst_score = self._analyze_analyst_consensus(final_state, recommendation)
        
        # 2. Investment debate strength
        invest_judge_decision = ""
        invest_debate_state = final_state.get("investment_debate_state", {})
        if isinstance(invest_debate_state, dict):
            invest_judge_decision = invest_debate_state.get("judge_decision", "")
        invest_score = self._analyze_debate_strength(invest_judge_decision, recommendation)
        
        # 3. Risk debate / final decision strength
        final_decision = final_state.get("final_trade_decision", "")
        risk_score = self._analyze_debate_strength(final_decision, recommendation)
        
        # Weighted average
        raw_score = (
            analyst_score * self.ANALYST_WEIGHT +
            invest_score * self.INVEST_DEBATE_WEIGHT +
            risk_score * self.RISK_DEBATE_WEIGHT
        )
        
        # Scale to 0.4-1.0 range
        confidence = self.BASE_CONFIDENCE + raw_score * (1.0 - self.BASE_CONFIDENCE)
        
        return round(min(1.0, max(self.BASE_CONFIDENCE, confidence)), 2)

    def _analyze_analyst_consensus(self, final_state: Dict[str, Any], recommendation: str) -> float:
        """
        Analyze consensus among the 4 analysts.
        
        Returns:
            float: Score between 0 and 1 (1 = all analysts agree)
        """
        reports = [
            final_state.get("market_report", ""),
            final_state.get("sentiment_report", ""),
            final_state.get("news_report", ""),
            final_state.get("fundamentals_report", "")
        ]
        
        signals = []
        for report in reports:
            if report:
                signal = self._extract_signal_from_text(report)
                if signal:
                    signals.append(signal)
        
        if not signals:
            return 0.5  # No signals, return neutral
        
        # Count matching signals
        matching_count = sum(1 for s in signals if s == recommendation)
        
        # Calculate consensus score
        consensus = matching_count / len(signals)
        
        return consensus

    def _extract_signal_from_text(self, text: str) -> str:
        """
        Extract trading signal (BUY/SELL/HOLD) from text.
        
        Returns:
            str: 'BUY', 'SELL', 'HOLD' or empty string
        """
        if not text:
            return ""
        
        text_lower = text.lower()
        
        # Count keyword occurrences
        buy_count = sum(1 for kw in self.BUY_KEYWORDS if kw.lower() in text_lower)
        sell_count = sum(1 for kw in self.SELL_KEYWORDS if kw.lower() in text_lower)
        hold_count = sum(1 for kw in self.HOLD_KEYWORDS if kw.lower() in text_lower)
        
        # Return the signal with highest count
        max_count = max(buy_count, sell_count, hold_count)
        if max_count == 0:
            return ""
        
        if buy_count == max_count:
            return "BUY"
        elif sell_count == max_count:
            return "SELL"
        else:
            return "HOLD"

    def _analyze_debate_strength(self, text: str, recommendation: str) -> float:
        """
        Analyze the strength/conviction level of a debate decision.
        
        Args:
            text: The judge decision or final trade decision text
            recommendation: The final recommendation (BUY/SELL/HOLD)
            
        Returns:
            float: Score between 0 and 1 (1 = very strong conviction)
        """
        if not text:
            return 0.5  # No text, return neutral
        
        text_lower = text.lower()
        
        # Count conviction keywords
        strong_count = sum(1 for kw in self.STRONG_CONVICTION_KEYWORDS if kw.lower() in text_lower)
        weak_count = sum(1 for kw in self.WEAK_CONVICTION_KEYWORDS if kw.lower() in text_lower)
        
        # Check if recommendation appears in text (alignment)
        recommendation_keywords = {
            "BUY": self.BUY_KEYWORDS,
            "SELL": self.SELL_KEYWORDS,
            "HOLD": self.HOLD_KEYWORDS
        }
        
        rec_keywords = recommendation_keywords.get(recommendation, [])
        alignment_count = sum(1 for kw in rec_keywords if kw.lower() in text_lower)
        
        # Calculate base strength from conviction keywords
        # More strong keywords = higher score, more weak keywords = lower score
        conviction_score = 0.5
        if strong_count > weak_count:
            conviction_score = min(1.0, 0.5 + (strong_count - weak_count) * 0.1)
        elif weak_count > strong_count:
            conviction_score = max(0.0, 0.5 - (weak_count - strong_count) * 0.1)
        
        # Boost score if recommendation is well-aligned
        alignment_boost = min(0.3, alignment_count * 0.05)
        
        final_score = min(1.0, conviction_score + alignment_boost)
        
        return final_score

    def get_detailed_scores(self, final_state: Dict[str, Any], recommendation: str) -> Dict[str, float]:
        """
        Get detailed breakdown of confidence scores (for debugging/display).
        
        Returns:
            dict: Individual scores for each dimension
        """
        analyst_score = self._analyze_analyst_consensus(final_state, recommendation)
        
        invest_judge_decision = ""
        invest_debate_state = final_state.get("investment_debate_state", {})
        if isinstance(invest_debate_state, dict):
            invest_judge_decision = invest_debate_state.get("judge_decision", "")
        invest_score = self._analyze_debate_strength(invest_judge_decision, recommendation)
        
        final_decision = final_state.get("final_trade_decision", "")
        risk_score = self._analyze_debate_strength(final_decision, recommendation)
        
        return {
            "analyst_consensus": round(analyst_score, 2),
            "invest_debate_strength": round(invest_score, 2),
            "risk_debate_strength": round(risk_score, 2),
            "final_confidence": self.calculate(final_state, recommendation)
        }
