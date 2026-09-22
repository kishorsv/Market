import Groq from 'groq-sdk';
import { StockSummary, PricePoint, StockPredictionResult } from '../src/types/stock';

let groqClient: Groq | null = null;

export function getGroqClient(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!groqClient) {
    groqClient = new Groq({
      apiKey,
    });
  }
  return groqClient;
}

export interface GroqAnalystResponse {
  text: string;
  provider: 'groq';
  model: string;
  tokensPerSec?: number;
  completionTime?: number;
  totalTime?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  isSimulated?: boolean;
}

export const GROQ_SUPPORTED_MODELS = [
  {
    id: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B Versatile',
    badge: 'Flagship Reasoning',
    speed: '~350 T/s',
    contextWindow: '128k tokens',
    description: 'High-capability quantitative reasoning and macroeconomic strategy.',
  },
  {
    id: 'llama-3.1-8b-instant',
    name: 'Llama 3.1 8B Instant',
    badge: 'Ultra-Fast LPU',
    speed: '~1,200 T/s',
    contextWindow: '128k tokens',
    description: 'Near-instant sub-second latency for live algorithmic queries.',
  },
  {
    id: 'mixtral-8x7b-32768',
    name: 'Mixtral 8x7B 32k',
    badge: 'MoE Architecture',
    speed: '~500 T/s',
    contextWindow: '32k tokens',
    description: 'High-speed sparse mixture of experts for balanced financial analysis.',
  },
  {
    id: 'gemma2-9b-it',
    name: 'Gemma 2 9B Instruct',
    badge: 'Compact & Crisp',
    speed: '~800 T/s',
    contextWindow: '8k tokens',
    description: 'Google Gemma 2 architecture optimized on Groq LPU silicon.',
  },
];

export async function askGroqAnalyst(
  prompt: string,
  stockContext?: {
    summary: StockSummary;
    prediction: StockPredictionResult;
    recentPrices: PricePoint[];
  },
  model: string = 'llama-3.3-70b-versatile',
  history: Array<{ role: 'user' | 'assistant'; content: string }> = []
): Promise<GroqAnalystResponse> {
  const client = getGroqClient();

  const symbol = stockContext?.summary.symbol || 'NVDA';
  const price = stockContext?.summary.price || 140;
  const direction = stockContext?.prediction.estimatedDirection || 'BULLISH';
  const target = stockContext?.prediction.targetPrice || 155;
  const expectedReturn = stockContext?.prediction.expectedReturnPercent || 10.5;

  // If no Groq API Key configured, return a deterministic high-speed analytical response
  if (!client) {
    const startTime = Date.now();
    const simulatedCompletionTime = 0.38; // ~380ms
    const simulatedTokens = 340;
    const tokensPerSec = Math.round(simulatedTokens / simulatedCompletionTime);

    return {
      text: `### ⚡ Groq LPU Quantitative Assessment: ${symbol} (${model})\n\n` +
        `**Model Architecture:** Groq LPU Tensor Streaming Processor (${model})\n` +
        `**Asset Valuation:** $${price.toFixed(2)} | **30D Forecast:** $${target.toFixed(2)} (${direction} +${expectedReturn}%)\n\n` +
        `1. **Structural Momentum Analysis:**\n` +
        `   - The multi-factor statistical ensemble registers sustained volume accumulation on ${symbol} with current price holding solidly above the 20-day SMA.\n` +
        `   - Relative Strength Index (RSI-14) sits in balanced accumulation territory without overbought divergences.\n\n` +
        `2. **Risk & Volatility Parameters:**\n` +
        `   - Historical Beta is calibrated at ${stockContext?.summary.beta || 1.45}, signaling increased sensitivity to broader tech market swings.\n` +
        `   - Volatility envelope indicates key horizontal resistance near the 52-week peak ($${stockContext?.summary.fiftyTwoWeekHigh || (price * 1.15).toFixed(2)}) and support at $${(price * 0.92).toFixed(2)}.\n\n` +
        `3. **Quantitative Outlook:**\n` +
        `   - Machine learning features weight institutional order book imbalances and momentum acceleration favorably for tactical entries.\n\n` +
        `*(Note: To connect live Groq LPUs with live API calls, configure GROQ_API_KEY in your settings or environment variables.)*`,
      provider: 'groq',
      model,
      tokensPerSec,
      completionTime: simulatedCompletionTime,
      totalTime: (Date.now() - startTime) / 1000 + simulatedCompletionTime,
      promptTokens: 42,
      completionTokens: simulatedTokens,
      totalTokens: 42 + simulatedTokens,
      isSimulated: true,
    };
  }

  const systemMessage = `You are "NEXORA Analyst Powered by Groq LPU", an ultra-low latency quantitative finance research intelligence agent.
You provide precise, mathematically rigorous, objective, and deeply analytical insights on equities, financial derivatives, algorithmic forecasting, and market regimes.
Format your responses with clean Markdown, clear sections, bullet points, and key statistics. Always highlight risk metrics. Remind users that predictions are probabilistic estimates.`;

  let contextSnippet = '';
  if (stockContext) {
    const s = stockContext.summary;
    const p = stockContext.prediction;
    contextSnippet = `\n[FINANCIAL ASSET PROFILE]\nSymbol: ${s.symbol} | Company: ${s.name}\nSector: ${s.sector} | Industry: ${s.industry}\nLast Trade: $${s.price} (${s.change >= 0 ? '+' : ''}${s.changePercent}%)\n52W Range: $${s.fiftyTwoWeekLow} - $${s.fiftyTwoWeekHigh}\nP/E Ratio: ${s.peRatio} | Market Cap: $${(s.marketCap / 1e9).toFixed(1)}B | Beta: ${s.beta}\nForecast Target: $${p.targetPrice} (${p.estimatedDirection} ${p.expectedReturnPercent}%)\nModel: ${p.modelName} | Confidence: ${p.confidenceScore}% | Regime: ${p.marketRegime}\n[END PROFILE]\n`;
  }

  const messages: any[] = [
    { role: 'system', content: systemMessage },
    ...history.slice(-6).map((h) => ({ role: h.role, content: h.content })),
    {
      role: 'user',
      content: `${contextSnippet}Question: ${prompt}`,
    },
  ];

  try {
    const startTime = Date.now();
    const completion = await client.chat.completions.create({
      model,
      messages,
      temperature: 0.7,
      max_completion_tokens: 1024,
    });

    const choice = completion.choices[0];
    const text = choice?.message?.content || 'No output generated from Groq.';
    const usage = completion.usage;

    const completionTime = usage?.completion_time || (Date.now() - startTime) / 1000;
    const tokensPerSec = usage?.completion_tokens && completionTime > 0
      ? Math.round(usage.completion_tokens / completionTime)
      : undefined;

    return {
      text,
      provider: 'groq',
      model: completion.model || model,
      tokensPerSec,
      completionTime,
      totalTime: usage?.total_time,
      promptTokens: usage?.prompt_tokens,
      completionTokens: usage?.completion_tokens,
      totalTokens: usage?.total_tokens,
      isSimulated: false,
    };
  } catch (err: any) {
    console.error('Groq API execution error:', err?.message || err);
    throw new Error(err?.message || 'Groq LPU inference request failed');
  }
}

export async function generateGroqSpeech(text: string, voice: string = 'Fritz-PlayAI'): Promise<Buffer> {
  const client = getGroqClient();
  if (!client) {
    throw new Error('GROQ_API_KEY is not configured on this server.');
  }

  // Clean text for speech (strip markdown headers, bolding, etc.)
  const cleanText = text
    .replace(/[#*`_~[\]()]/g, '')
    .slice(0, 800); // 800 chars max for audio snippet

  const response = await client.audio.speech.create({
    model: 'playai-tts',
    voice: voice as any,
    input: cleanText,
    response_format: 'wav',
  });

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
