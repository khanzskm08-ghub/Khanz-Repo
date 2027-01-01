
export interface MarketSummary {
  trendDirection: string;
  priceBehavior: string;
  keySupportResistance: string;
  indicatorAlignments: string;
}

export interface OpenInterestAnalysis {
  ceVsPeStrength: string;
  buildUpOrUnwinding: string;
  majorStrikeLevels: string;
  marketBias: string;
}

export interface OptionChainInsight {
  heavyCePeActivity: string;
  impliedVolatilityTrend: string;
  pcr: string;
}

export interface TechnicalIndicatorAnalysis {
  emaVwapTrend: string;
  adx: string;
  rsiStochastic: string;
  divergences: string;
}

export interface PriceActionPattern {
  name: string;
  explanation: string;
  significance: 'Bullish' | 'Bearish' | 'Neutral';
}

export interface PriceActionPatternsAnalysis {
  detectedPatterns: PriceActionPattern[];
  structuralContext: string;
}

export interface ScoringMetrics {
  directionalAlignment: number; // 0-100
  volumeOiConfirmation: number; // 0-100
  liquidityScore: number;       // 0-100
  historicalSuccessRate: number;// 0-100
  totalScore: number;           // 0-100
}

export interface RecommendedContract {
  indexOrStock: string;
  optionType: 'CE' | 'PE';
  strikePrice: string;
  expiryDate: string;
  entryPrice: string;
  stopLoss: string;
  targetPrice: string;
  winProbability: string; // e.g. "85%"
  huntProbability: string; // e.g. "75%"
  smcKey: string; // e.g. "Inducement FVG Fill"
  confidenceReason: string;
  riskRewardRatio: string; // e.g. "1:4.5"
  scoringMetrics?: ScoringMetrics;
}

export interface FinalTradingDecision {
  marketBias: 'Bullish' | 'Bearish' | 'Neutral';
  entryZone: string;
  stopLoss: string;
  target1: string;
  target2: string;
  confidence: string;
  riskRewardRatio?: string;
  recommendedContract?: RecommendedContract;
}

export interface Reasoning {
  summary: string;
  alignment: string;
  potential: string;
}

export interface GammaBlastAnalysis {
  gammaBlastZone: string;
  gammaBlastPercentage: string;
  reasoning: string;
}

export interface TradingAnalysis {
  marketSummary: MarketSummary;
  openInterestAnalysis: OpenInterestAnalysis;
  optionChainInsight: OptionChainInsight;
  technicalIndicatorAnalysis: TechnicalIndicatorAnalysis;
  priceActionPatterns: PriceActionPatternsAnalysis;
  gammaBlastAnalysis: GammaBlastAnalysis;
  finalTradingDecision: FinalTradingDecision;
  reasoning: Reasoning;
}

export interface TradeHistoryItem extends FinalTradingDecision {
  id: number;
  timestamp: string;
}
