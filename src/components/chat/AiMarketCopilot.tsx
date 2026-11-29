import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  ShieldCheck,
  TrendingUp,
  Cpu,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AiMarketCopilot: React.FC = () => {
  const { selectedStock, stockSummary, selectedSymbol } = useApp();
  const currentSymbol = selectedStock?.symbol || selectedSymbol || 'NIFTY';
  const currentName = selectedStock?.name || 'Nifty 50';
  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; content: string; provider?: string }>
  >([
    {
      role: 'assistant',
      content: `✦ AI INSIGHT • Real-time Intelligence Engine

AI Market Insight
"Market momentum is currently testing key technical support levels with bullish divergence on 14-period RSI. Institutional order flow reflects sustained accumulation in benchmark derivatives."

I am your institutional market copilot powered by Groq LPU & Gemini. Ask me about support/resistance levels, option chain skew, Greeks, or risk exposures.`,
      provider: 'Groq LPU (Llama 3.3 70B) & Gemini 2.5',
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleSend = async (userText?: string) => {
    const text = userText || input;
    if (!text.trim() || loading) return;

    const newMessages = [...messages, { role: 'user' as const, content: text }];
    setMessages(newMessages);
    if (!userText) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          context: {
            symbol: currentSymbol,
            price: selectedStock?.price || stockSummary?.currentPrice,
            changePercent: selectedStock?.changePercent || stockSummary?.changePercent,
          },
          conversationHistory: newMessages.slice(-6),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages([
          ...newMessages,
          {
            role: 'assistant',
            content: data.reply,
            provider: data.provider,
          },
        ]);
      } else {
        setMessages([
          ...newMessages,
          {
            role: 'assistant',
            content: 'Unable to connect to AI engine. Please verify network or API keys.',
          },
        ]);
      }
    } catch (err) {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: 'Error processing market analysis request.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="bg-surface border border-hairline rounded-xl flex flex-col h-[600px] shadow-2xl overflow-hidden ai-glow"
      id="ai-market-copilot"
    >
      {/* Copilot Header */}
      <div className="p-4 border-b border-hairline flex items-center justify-between bg-sidebar/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent/20 via-accent/20 to-ai/20 border border-accent/40 flex items-center justify-center text-ai">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-gradient-to-r from-accent/20 to-ai/20 text-ai border border-ai/40">
                ✦ AI INSIGHT
              </span>
              <h2 className="text-sm font-bold text-ink">ARTHA AI Market Copilot</h2>
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20 font-mono">
                Groq 1,000+ T/s
              </span>
            </div>
            <p className="text-[11px] text-ink-secondary mt-0.5">
              Active Context: <strong className="text-ink font-mono">{currentSymbol}</strong> <span className="text-ink-muted">({currentName})</span> • Grounded Quantitative Signals
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMessages([messages[0]])}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
            title="Reset conversation"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div key={idx} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent/20 to-ai/20 border border-accent/40 flex items-center justify-center text-ai shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}
              <div
                className={`max-w-[85%] p-3.5 rounded-xl text-xs leading-relaxed ${
                  isUser
                    ? 'bg-accent text-accent-contrast rounded-br-none shadow-md'
                    : 'bg-sidebar text-ink border border-hairline rounded-bl-none shadow-md'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.provider && (
                  <div className="mt-2.5 pt-2 border-t border-hairline flex items-center justify-between text-[10px] text-ink-muted font-mono">
                    <span>Engine: {m.provider}</span>
                    <span className="flex items-center gap-1 text-[#F59E0B]">
                      <ShieldCheck className="w-3 h-3" /> Grounded Analysis
                    </span>
                  </div>
                )}
              </div>
              {isUser && (
                <div className="w-7 h-7 rounded-full bg-elevated border border-hairline flex items-center justify-center text-ink-secondary shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-3 items-center text-ink-secondary text-xs">
            <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-ai animate-pulse">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span className="animate-pulse">Synthesizing institutional technicals and option skew...</span>
          </div>
        )}
      </div>

      {/* Suggested Prompt Chips */}
      <div className="px-4 py-2 bg-sidebar/60 border-t border-hairline flex gap-2 overflow-x-auto scrollbar-none">
        {[
          `Analyze ${currentSymbol} technical momentum`,
          `What are key support & resistance zones?`,
          `Explain option chain PCR & max pain strike`,
          `Risk factors for short-term swing position`,
        ].map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSend(prompt)}
            className="px-2.5 py-1 rounded-md bg-elevated hover:bg-hairline border border-hairline hover:border-accent/50 text-ink-secondary hover:text-ink text-[11px] whitespace-nowrap transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-hairline bg-sidebar">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            id="ai-market-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask ARTHA AI about technicals, Greeks, or market structure..."
            className="flex-1 bg-surface border border-hairline rounded-lg px-3 py-2 text-xs text-ink placeholder-[#667085] focus:outline-none focus:border-accent transition-colors"
          />
          <button
            type="submit"
            id="ai-send-btn"
            disabled={!input.trim() || loading}
            className="p-2 bg-gradient-to-r from-accent to-accent-strong hover:from-accent-strong hover:to-accent-strong disabled:opacity-40 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-blue-600/20 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
        <div className="text-[10px] text-ink-muted text-center mt-1.5 font-sans">
          Institutional intelligence only. Not SEBI registered investment advice or guaranteed return forecasts.
        </div>
      </div>
    </div>
  );
};
