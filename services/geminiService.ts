
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { TradingAnalysis } from '../types';

export class ApiKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiKeyError';
  }
}

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    marketSummary: {
      type: Type.OBJECT,
      properties: {
        trendDirection: { type: Type.STRING },
        priceBehavior: { type: Type.STRING },
        keySupportResistance: { type: Type.STRING },
        indicatorAlignments: { type: Type.STRING },
      },
      required: ['trendDirection', 'priceBehavior', 'keySupportResistance', 'indicatorAlignments']
    },
    openInterestAnalysis: {
      type: Type.OBJECT,
      properties: {
        ceVsPeStrength: { type: Type.STRING },
        buildUpOrUnwinding: { type: Type.STRING },
        majorStrikeLevels: { type: Type.STRING },
        marketBias: { type: Type.STRING },
      },
      required: ['ceVsPeStrength', 'buildUpOrUnwinding', 'majorStrikeLevels', 'marketBias']
    },
    optionChainInsight: {
      type: Type.OBJECT,
      properties: {
        heavyCePeActivity: { type: Type.STRING },
        impliedVolatilityTrend: { type: Type.STRING },
        pcr: { type: Type.STRING },
      },
      required: ['heavyCePeActivity', 'impliedVolatilityTrend', 'pcr']
    },
    technicalIndicatorAnalysis: {
      type: Type.OBJECT,
      properties: {
        emaVwapTrend: { type: Type.STRING },
        adx: { type: Type.STRING },
        rsiStochastic: { type: Type.STRING },
        divergences: { type: Type.STRING },
      },
      required: ['emaVwapTrend', 'adx', 'rsiStochastic', 'divergences']
    },
    priceActionPatterns: {
      type: Type.OBJECT,
      properties: {
        detectedPatterns: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              explanation: { type: Type.STRING },
              significance: { type: Type.STRING, enum: ['Bullish', 'Bearish', 'Neutral'] }
            },
            required: ['name', 'explanation', 'significance']
          }
        },
        structuralContext: { type: Type.STRING }
      },
      required: ['detectedPatterns', 'structuralContext']
    },
    gammaBlastAnalysis: {
      type: Type.OBJECT,
      properties: {
        gammaBlastZone: { type: Type.STRING },
        gammaBlastPercentage: { type: Type.STRING },
        reasoning: { type: Type.STRING },
      },
      required: ['gammaBlastZone', 'gammaBlastPercentage', 'reasoning']
    },
    finalTradingDecision: {
      type: Type.OBJECT,
      properties: {
        marketBias: { type: Type.STRING, enum: ['Bullish', 'Bearish', 'Neutral'] },
        entryZone: { type: Type.STRING },
        stopLoss: { type: Type.STRING },
        target1: { type: Type.STRING },
        target2: { type: Type.STRING },
        confidence: { type: Type.STRING },
        riskRewardRatio: { type: Type.STRING },
        recommendedContract: {
          type: Type.OBJECT,
          properties: {
            indexOrStock: { type: Type.STRING },
            optionType: { type: Type.STRING, enum: ['CE', 'PE'] },
            strikePrice: { type: Type.STRING },
            expiryDate: { type: Type.STRING },
            entryPrice: { type: Type.STRING },
            stopLoss: { type: Type.STRING },
            targetPrice: { type: Type.STRING },
            winProbability: { type: Type.STRING },
            huntProbability: { type: Type.STRING },
            smcKey: { type: Type.STRING },
            confidenceReason: { type: Type.STRING },
            riskRewardRatio: { type: Type.STRING },
            scoringMetrics: {
              type: Type.OBJECT,
              properties: {
                directionalAlignment: { type: Type.NUMBER },
                volumeOiConfirmation: { type: Type.NUMBER },
                liquidityScore: { type: Type.NUMBER },
                historicalSuccessRate: { type: Type.NUMBER },
                totalScore: { type: Type.NUMBER },
              },
              required: ['directionalAlignment', 'volumeOiConfirmation', 'liquidityScore', 'historicalSuccessRate', 'totalScore']
            }
          },
          required: ['indexOrStock', 'optionType', 'strikePrice', 'expiryDate', 'entryPrice', 'stopLoss', 'targetPrice', 'winProbability', 'huntProbability', 'smcKey', 'confidenceReason', 'riskRewardRatio', 'scoringMetrics']
        }
      },
      required: ['marketBias', 'entryZone', 'stopLoss', 'target1', 'target2', 'confidence']
    },
    reasoning: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        alignment: { type: Type.STRING },
        potential: { type: Type.STRING },
      },
      required: ['summary', 'alignment', 'potential']
    },
  },
  required: [
    'marketSummary',
    'openInterestAnalysis',
    'optionChainInsight',
    'technicalIndicatorAnalysis',
    'priceActionPatterns',
    'gammaBlastAnalysis',
    'finalTradingDecision',
    'reasoning'
  ]
};

export const analyzeChart = async (images: { base64: string; mimeType: string }[], niftyPrice: string): Promise<TradingAnalysis> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new ApiKeyError("API_KEY is not available.");
  const ai = new GoogleGenAI({ apiKey });

  const imageParts = images.map(image => ({
    inlineData: {
      mimeType: image.mimeType,
      data: image.base64,
    },
  }));

  const prompt = `
    You are the Skyalgo.Ai V 1.4 PRO Neural Engine. 
    A previous trade failed because of an early entry/SL hit. You must be MORE ADVANCED and STRIKE-SENSITIVE.
    
    ### 🛡️ ANTI-SL PROTECTION LOGIC (TRIPLE-CONFIRMATION):
    1. **Liquidity Sweep**: Identify if price has taken out a significant high/low (Stop Run) BEFORE looking for an entry.
    2. **Market Structure Shift (MSS)**: Wait for a clear break of the most recent internal structure high/low with a strong displacement candle.
    3. **Optimal Trade Entry (OTE)**: Only suggest entries in the "Golden Zone" (pullback to a Fair Value Gap or mitigated Order Block).
    
    ### 🎨 PRICE ACTION PATTERN DETECTION:
    Scan the provided chart images for the following classical patterns:
    - **Double Tops / Double Bottoms**
    - **Head and Shoulders / Inverted Head and Shoulders**
    - **Bullish / Bearish Flags**
    - **Symmetrical / Ascending / Descending Pennants**
    For each pattern found, provide its name, a brief explanation of why it is valid on this chart, and its bias.
    
    ### 🎯 DATA EXTRACTION:
    - Current Spot Price: Extract strictly from the provided chart image (check the right-side axis price labels). Use ${niftyPrice || 'the value on the chart axis'} as reference.
    
    ### 🧠 INSTITUTIONAL ALGORITHM:
    - Look for "Inducement" traps where retail enters too early based on simple patterns.
    - Prioritize trades with a Risk:Reward of at least 1:3.
    - If the chart shows high volatility without structural clarity, return "Neutral".
    - "smcKey" must specify the exact Smart Money concept found.

    ### 💎 SCORING CRITERIA:
    - Only provide a RecommendedContract if the 'totalScore' in scoringMetrics is >= 85%.
    - If below 85%, omit the recommendedContract.

    Return strictly in JSON format matching the schema.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: {
      parts: [{ text: prompt }, ...imageParts],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: analysisSchema,
      thinkingConfig: { thinkingBudget: 4000 }
    },
  });

  try {
    let jsonText = response.text.trim();
    if (jsonText.startsWith("```json")) jsonText = jsonText.slice(7, -3);
    else if (jsonText.startsWith("```")) jsonText = jsonText.slice(3, -3);
    return JSON.parse(jsonText) as TradingAnalysis;
  } catch (e) {
    console.error("JSON Parsing Error:", e, response.text);
    throw new Error("Neural Engine Error: Analysis failed. Ensure images show clear candle structure.");
  }
};

export const generateSpeech = async (text: string, language: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new ApiKeyError("API_KEY is missing.");
  const ai = new GoogleGenAI({ apiKey });

  let textToSpeak = text;
  if (language !== 'en') {
    const translation = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Translate the following professional trading analysis to ${language}: ${text}. Return ONLY the translated text.`,
    });
    textToSpeak = translation.text;
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: textToSpeak }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
};
