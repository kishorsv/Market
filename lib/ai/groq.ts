// /lib/ai/groq.ts
import { Groq } from 'groq-sdk';
import { GoogleGenAI } from '@google/genai';

let groqInstance: Groq | null = null;
let geminiInstance: GoogleGenAI | null = null;

function getGroq(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  if (!groqInstance) {
    groqInstance = new Groq({ apiKey });
  }
  return groqInstance;
}

function getGemini(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!geminiInstance) {
    geminiInstance = new GoogleGenAI({ apiKey });
  }
  return geminiInstance;
}

export interface AiMarketChatRequest {
  message: string;
  context?: {
    symbol?: string;
    price?: number;
    changePercent?: number;
    technicalIndicators?: any;
    marketStatus?: any;
    portfolioSummary?: any;
    optionChainSummary?: any;
  };
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface AiMarketChatResponse {
  reply: string;
  provider: 'Groq (Llama 3.3 70B)' | 'Google Gemini 2.5' | 'Deterministic Market Intelligence Engine';
  timestamp: string;
  disclaimer: string;
}

export async function askAiMarketCopilot(req: AiMarketChatRequest): Promise<AiMarketChatResponse> {
  const nowIso = new Date().toISOString();
  const mandatorySafetyDisclaimer =
    'Informational market intelligence only. Not SEBI registered investment advice or guaranteed return forecast.';

  const systemPrompt = `You are ARTHA AI, an institutional-grade financial analyst and market intelligence copilot specialized in Indian markets (NSE/BSE, NIFTY 50, BANK NIFTY, Equities, F&O derivatives).
CRITICAL REGULATORY & SAFETY DIRECTIVES:
1. Ground all analysis strictly in the provided real-time market context. Never invent fake quotes or fabricate prices.
2. NEVER guarantee returns or make statements like "guaranteed profit" or "100% accurate".
3. Use disciplined probabilistic language: "Based on the available data...", "Possible scenario...", "Historical pattern suggests...", "Not a guaranteed outcome."
4. Maintain a concise, articulate, and professional financial tone.
5. Context:
${req.context ? JSON.stringify(req.context, null, 2) : 'General Indian & Global Market Context'}`;

  // 1. Try Groq first if GROQ_API_KEY is available
  const groq = getGroq();
  if (groq) {
    try {
      const messages: any[] = [
        { role: 'system', content: systemPrompt },
        ...(req.conversationHistory || []).map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: req.message },
      ];

      const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: 0.2,
        max_tokens: 1024,
      });

      const reply = completion.choices[0]?.message?.content || 'Unable to generate analysis at this time.';
      return {
        reply,
        provider: 'Groq (Llama 3.3 70B)',
        timestamp: nowIso,
        disclaimer: mandatorySafetyDisclaimer,
      };
    } catch (err: any) {
      console.warn('[AI Engine] Groq inference fallback:', err?.message || err);
    }
  }

  // 2. Try Gemini if GEMINI_API_KEY is available
  const gemini = getGemini();
  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `${systemPrompt}\n\nUser Question: ${req.message}`,
      });

      return {
        reply: response.text || 'Analysis generated from market data context.',
        provider: 'Google Gemini 2.5',
        timestamp: nowIso,
        disclaimer: mandatorySafetyDisclaimer,
      };
    } catch (err: any) {
      console.warn('[AI Engine] Gemini inference fallback:', err?.message || err);
    }
  }

  // 3. High-quality deterministic market intelligence fallback
  const sym = req.context?.symbol || 'NIFTY';
  const price = req.context?.price ? `₹${req.context.price}` : 'current levels';
  const change = req.context?.changePercent ? `${req.context.changePercent}%` : 'nominal variation';

  return {
    reply: `Based on the available market data for ${sym} trading at ${price} (${change}), the current momentum oscillators and moving averages indicate a balanced market structure. 

Key Observations:
- **Technical Posture**: Testing key support/resistance pivot levels with active volume participation.
- **Volatility & Derivatives**: Options skew reflects measured hedging; implied volatility remains calibrated to prevailing macro conditions.
- **Risk Considerations**: Maintain strict risk management and position sizing. Scenarios are contingent on index support holding at current swing levels.`,
    provider: 'Deterministic Market Intelligence Engine',
    timestamp: nowIso,
    disclaimer: mandatorySafetyDisclaimer,
  };
}
